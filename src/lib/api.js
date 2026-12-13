// Business logic on top of the small database interface.
// Pages call these functions; they never talk to Firestore directly.

import { db, newId } from './db'
import { tAll } from '../i18n'
import { PLANS, planOf } from './plans'
import { monthKey, randomCode, uniq } from './utils'
import { translateAll, detectLanguage } from './translate'
import { cleanText } from './moderation'
import { buildTask, buildUpdate, applyUpdate } from './tasks'
import { isOrgAdmin, isPlatformAdmin, isEventCoordinator, roleOf, hasLegacyRole, coordinatorMigration, canBeCoordinator } from './roles'
import { matchGeneratedTeams, buildCustomTeam } from './teams'

// ---------- helpers ----------
// Roles (institution admin / member, event coordinator / participant) live in lib/roles.js
export {
  isOrgAdmin,
  isOrgAdminOf,
  canCreateEvents,
  isEventCoordinator,
  isLeadCoordinator,
  coordinatorReason,
  canApproveRegistration,
  personEventRole,
  canBeCoordinator,
} from './roles'
export const isAdmin = isPlatformAdmin

export function canSeeEvent(event, user) {
  if (!event) return false
  if (event.audience === 'public') return true
  if (!user) return false
  if (isAdmin(user)) return true
  return event.visibleTo?.includes(user.institutionId)
}

export const isPast = (event) => (event.endAt || event.startAt) < Date.now()
export const isActiveEvent = (e) => e.status === 'published' && !isPast(e)

async function logAdmin(admin, action, details) {
  await db.add('adminLogs', { action, details, adminId: admin.id, adminName: admin.name, createdAt: Date.now() })
}

// The admins of an institution (to tell them about new members, invitations and so on)
export async function orgAdminIds(institutionId, inst = null) {
  if (!institutionId) return []
  const [members, doc] = await Promise.all([
    db.list('users', [['institutionId', '==', institutionId]]).catch(() => []),
    inst ? Promise.resolve(inst) : db.get('institutions', institutionId).catch(() => null),
  ])
  return uniq([...(doc?.coordinatorIds || []), ...members.filter(isOrgAdmin).map((m) => m.id)])
}

export async function notify(userIds, kind, titleKey, vars, link) {
  const ids = uniq(userIds.filter(Boolean))
  if (!ids.length) return
  const title = tAll(titleKey + '.title', vars)
  const body = tAll(titleKey + '.body', vars)
  const now = Date.now()
  await db.batch(
    ids.map((userId) => ({
      type: 'add',
      col: 'notifications',
      id: newId('n'),
      data: { userId, kind, title, body, link, read: false, createdAt: now },
    })),
  )
}

// ---------- profiles & institutions (F1, F2) ----------
export async function createProfile(authUser, data) {
  const profile = {
    name: data.name.trim(),
    email: authUser.email,
    preferredLanguage: data.preferredLanguage || 'en',
    grade: data.grade || '',
    under18: !!data.under18,
    role: 'member',
    institutionId: null,
    approved: true,
    suspended: false,
    mutedUserIds: [],
    consentAt: Date.now(),
    createdAt: Date.now(),
  }
  await db.set('users', authUser.uid, profile)
  if (data.inviteCode) await joinInstitution({ id: authUser.uid, ...profile }, data.inviteCode)
  return profile
}

export async function findInstitutionByCode(code) {
  const list = await db.list('institutions', [['inviteCode', '==', code.trim().toUpperCase()]])
  return list.find((i) => i.status === 'approved') || null
}

export async function getUsage(institutionId) {
  const [sub, members, events] = await Promise.all([
    db.get('subscriptions', institutionId),
    db.list('users', [['institutionId', '==', institutionId]]),
    db.list('events', [['hostInstitutionId', '==', institutionId]]),
  ])
  const plan = planOf(sub)
  return {
    sub,
    plan,
    members: members.length,
    activeEvents: events.filter(isActiveEvent).length,
    translated: sub?.usage?.[monthKey()]?.translated || 0,
  }
}

export async function joinInstitution(user, code) {
  const inst = await findInstitutionByCode(code)
  if (!inst) throw new Error('err.invalidCode')
  const usage = await getUsage(inst.id)
  if (usage.members >= usage.plan.members) throw new Error('err.memberLimit')
  // Students under 18 must be approved by a teacher before they can register or chat.
  // An admin who joins keeps the admin role.
  const admin = isAdmin(user)
  const approved = admin || !user.under18
  await db.update('users', user.id, { institutionId: inst.id, approved, role: admin ? 'admin' : 'member' })
  if (!approved) {
    await notify(await orgAdminIds(inst.id, inst), 'approval', 'n.approval', { name: user.name }, '/manage?tab=members')
  }
  return inst
}

export async function registerInstitution(user, data) {
  const id = newId('inst_')
  await db.set('institutions', id, {
    name: data.name.trim(),
    type: data.type,
    district: data.district,
    description: data.description || '',
    contactName: user.name,
    contactEmail: user.email,
    logo: data.logo || '🏫',
    logoUrl: data.logoUrl || '',
    color: data.color || 'from-violet-500 to-fuchsia-500',
    inviteCode: randomCode(6),
    coordinatorIds: [user.id],
    status: 'pending',
    createdAt: Date.now(),
  })
  await db.set('subscriptions', id, { institutionId: id, plan: 'free', status: 'active', usage: {}, receipts: [] })
  if (isAdmin(user)) {
    // An admin keeps the admin role and approves their own institution straight away
    await db.update('users', user.id, { institutionId: id, approved: true })
    await setInstitutionStatus(user, { id, name: data.name.trim(), coordinatorIds: [user.id] }, 'approved')
    return id
  }
  await db.update('users', user.id, { institutionId: id, role: 'orgAdmin', approved: true })
  const admins = await db.list('users', [['role', '==', 'admin']])
  await notify(admins.map((a) => a.id), 'admin', 'n.newInstitution', { name: data.name }, '/admin?tab=institutions')
  return id
}

export async function setInstitutionStatus(admin, inst, status) {
  await db.update('institutions', inst.id, { status })
  await logAdmin(admin, `institution.${status === 'approved' ? 'approve' : status === 'rejected' ? 'reject' : 'suspend'}`, `${status}: ${inst.name}`)
  await notify(await orgAdminIds(inst.id, inst), 'admin', status === 'approved' ? 'n.instApproved' : 'n.instRejected', { name: inst.name }, '/manage')
}

export async function approveMember(coordinator, member) {
  await db.update('users', member.id, { approved: true })
  await notify([member.id], 'approval', 'n.accountApproved', {}, '/dashboard')
}

// An institution admin makes a member an admin, or an admin a member again
export async function setMemberRole(member, role) {
  if (!['orgAdmin', 'member'].includes(role)) throw new Error('err.generic')
  await db.update('users', member.id, { role })
  if (role === 'orgAdmin' && roleOf(member) !== 'orgAdmin') await notify([member.id], 'approval', 'n.madeOrgAdmin', {}, '/manage')
}

export async function removeMember(member) {
  await db.update('users', member.id, { institutionId: null, role: 'member', approved: true })
}

// Older accounts move to the new role names when they sign in (see lib/roles.js)
export async function migrateMyRole(user) {
  if (!hasLegacyRole(user)) return
  await db.update('users', user.id, { role: roleOf(user) })
}

// ---------- plans (F17) ----------
export async function requestPlanChange(user, institutionId, toPlan, method, reference) {
  const usage = await getUsage(institutionId)
  const fromPlan = usage.plan.id
  if (PLANS[toPlan].price === 0) {
    // Downgrading to Free is immediate
    await db.update('subscriptions', institutionId, { plan: 'free' })
    return 'done'
  }
  await db.add('planRequests', {
    institutionId,
    fromPlan,
    toPlan,
    method,
    reference: reference || '',
    requestedBy: user.id,
    status: 'pending',
    createdAt: Date.now(),
  })
  const admins = await db.list('users', [['role', '==', 'admin']])
  await notify(admins.map((a) => a.id), 'admin', 'n.planRequest', {}, '/admin?tab=plans')
  return 'pending'
}

export async function resolvePlanRequest(admin, req, approve) {
  await db.update('planRequests', req.id, { status: approve ? 'approved' : 'rejected', resolvedAt: Date.now() })
  if (approve) {
    const sub = await db.get('subscriptions', req.institutionId)
    const receipt = {
      id: `RC-${new Date().getFullYear()}-${randomCode(4)}`,
      plan: req.toPlan,
      amount: (PLANS[req.toPlan].price || 0) * 12,
      method: req.method,
      paidAt: Date.now(),
    }
    await db.set(
      'subscriptions',
      req.institutionId,
      {
        ...(sub || { institutionId: req.institutionId, usage: {} }),
        plan: req.toPlan,
        status: 'active',
        renewalDate: Date.now() + 365 * 86400000,
        receipts: [...(sub?.receipts || []), receipt],
      },
    )
    const inst = await db.get('institutions', req.institutionId)
    await logAdmin(admin, 'plan.change', `${inst?.name} moved to ${req.toPlan} (receipt ${receipt.id})`)
  }
  await notify([req.requestedBy], 'admin', approve ? 'n.planApproved' : 'n.planRejected', { plan: req.toPlan.charAt(0).toUpperCase() + req.toPlan.slice(1) }, '/manage?tab=plan')
}

// ---------- events (F3, F4) ----------
export async function createEvent(user, data) {
  const usage = await getUsage(user.institutionId)
  if (usage.activeEvents >= usage.plan.activeEvents) throw new Error('err.eventLimit')
  const id = newId('e_')
  const event = {
    ...data,
    hostInstitutionId: user.institutionId,
    coOrganiserIds: [],
    institutionIds: [user.institutionId],
    visibleTo: uniq([user.institutionId, ...(data.visibleTo || [])]),
    status: 'published',
    results: [],
    // The person who creates the event coordinates it (they can hand it to others later)
    coordinatorIds: [user.id],
    createdBy: user.id,
    createdAt: Date.now(),
  }
  await db.set('events', id, event)
  for (const instId of data.inviteInstitutionIds || []) await inviteInstitution(user, { id, ...event }, instId)
  return id
}

export async function updateEvent(user, event, patch) {
  const important = ['startAt', 'endAt', 'venue'].some((k) => patch[k] !== undefined && patch[k] !== event[k])
  const next = { ...patch }
  if (patch.visibleTo) next.visibleTo = uniq([...event.institutionIds, ...patch.visibleTo])
  delete next.inviteInstitutionIds
  await db.update('events', event.id, next)
  if (important) {
    const regs = await db.list('registrations', [['eventId', '==', event.id]])
    await notify(regs.filter((r) => ['approved', 'pending', 'waitlist'].includes(r.status)).map((r) => r.userId), 'event', 'n.eventChanged', { title: event.title }, `/events/${event.id}`)
  }
}

export async function cancelEvent(user, event, reason = '') {
  await db.update('events', event.id, { status: 'cancelled', cancelReason: reason })
  const regs = await db.list('registrations', [['eventId', '==', event.id]])
  await notify(regs.map((r) => r.userId), 'event', 'n.eventCancelled', { title: event.title }, `/events/${event.id}`)
  const text = `${event.title} has been cancelled.${reason ? ' ' + reason : ''}`
  await postAnnouncement(user, event, { en: text, si: null, ta: null }, true, { autoTranslate: true })
}

export async function completeEvent(event) {
  await db.update('events', event.id, { status: 'completed' })
  const regs = await db.list('registrations', [['eventId', '==', event.id]])
  await notify(regs.filter((r) => r.checkInTime).map((r) => r.userId), 'feedback', 'n.feedback', { title: event.title }, `/events/${event.id}?tab=feedback`)
}

export async function inviteInstitution(user, event, institutionId) {
  const existing = await db.list('invitations', [['eventId', '==', event.id]])
  if (existing.some((i) => i.toInstitutionId === institutionId && i.status !== 'declined')) return
  await db.add('invitations', {
    eventId: event.id,
    eventTitle: event.title,
    fromInstitutionId: event.hostInstitutionId,
    toInstitutionId: institutionId,
    invitedBy: user.id,
    status: 'pending',
    createdAt: Date.now(),
  })
  const host = await db.get('institutions', event.hostInstitutionId)
  await notify(await orgAdminIds(institutionId), 'invitation', 'n.invitation', { inst: host?.name, title: event.title }, '/manage?tab=invitations')
}

export async function respondInvitation(user, inv, accept) {
  await db.update('invitations', inv.id, { status: accept ? 'accepted' : 'declined', respondedAt: Date.now() })
  if (accept) {
    await db.update('events', inv.eventId, {
      coOrganiserIds: db.arrayUnion(inv.toInstitutionId),
      institutionIds: db.arrayUnion(inv.toInstitutionId),
      visibleTo: db.arrayUnion(inv.toInstitutionId),
    })
  }
  const to = await db.get('institutions', inv.toInstitutionId)
  await notify(await orgAdminIds(inv.fromInstitutionId), 'invitation', accept ? 'n.invAccepted' : 'n.invDeclined', { inst: to?.name, title: inv.eventTitle || '' }, `/events/${inv.eventId}?tab=planning`)
}

export async function removeCoOrganiser(event, institutionId) {
  await db.update('events', event.id, {
    coOrganiserIds: db.arrayRemove(institutionId),
    institutionIds: db.arrayRemove(institutionId),
  })
  // People from that institution no longer coordinate the event
  const members = await db.list('users', [['institutionId', '==', institutionId]]).catch(() => [])
  const gone = members.map((m) => m.id).filter((id) => event.coordinatorIds?.includes(id))
  if (gone.length) await db.update('events', event.id, { coordinatorIds: db.arrayRemove(...gone) })
}

// ---------- event roles ----------
// Coordinators give or take away the coordinator role for this event only. The person
// must belong to one of the organising institutions (firestore.rules checks this too).
export async function setEventCoordinator(user, event, person, give) {
  if (give && !canBeCoordinator(event, person)) throw new Error('err.coordinatorInst')
  await moveOldEventRoles(event)
  await db.update('events', event.id, { coordinatorIds: give ? db.arrayUnion(person.id) : db.arrayRemove(person.id) })
  if (person.id !== user.id) {
    await notify([person.id], 'event', give ? 'n.madeCoordinator' : 'n.coordinatorRemoved', { title: event.title }, `/events/${event.id}`)
  }
}

// Events made before event roles: move the creator and the members who had
// "organiser access" into coordinatorIds (running it twice does no harm)
export async function moveOldEventRoles(event) {
  const patch = coordinatorMigration(event)
  if (patch) await db.update('events', event.id, patch)
}

// ---------- event tasks (F4) ----------
// The event's coordinators add, assign and delete tasks. A task goes to an organising
// institution, a team, a person whose registration is approved, or a coordinator (see lib/tasks.js).
export const canManageTasks = (event, user) => isEventCoordinator(event, user)

export async function addTask(user, event, { title, assignTo, regs, teams, coordinators, dueAt }) {
  const task = buildTask(event, user, { title, assignTo, regs, teams, coordinators, dueAt })
  await db.add('tasks', task)
  const people = task.assigneeId ? [task.assigneeId] : task.teamMemberIds
  const others = people.filter((id) => id !== user.id)
  if (others.length) {
    await notify(others, 'task', task.teamId ? 'n.teamTaskAssigned' : 'n.taskAssigned', { title: event.title, task: task.title, team: task.teamName }, `/events/${event.id}?tab=tasks`)
  }
  return task
}

// A new status and/or a note. The person the task is given to (or anyone in the team)
// can do this on their own tasks; coordinators can do it on any task of the event.
export async function postTaskUpdate(user, event, task, { status, text }) {
  const update = buildUpdate(user, { status, text })
  await db.update('tasks', task.id, applyUpdate(task, update))
  // Let the person who added the task know
  if (task.createdBy && task.createdBy !== user.id) {
    await notify([task.createdBy], 'task', update.status === 'done' ? 'n.taskDone' : 'n.taskUpdate', { name: user.name, task: task.title }, `/events/${event.id}?tab=tasks`)
  }
  return update
}

export async function deleteTask(task) {
  await db.remove('tasks', task.id)
}

// Tasks used to be kept inside the event document. Move any old ones to the
// tasks collection (same id every time, so running it twice does no harm).
export async function moveOldTasks(user, event) {
  let failed = false
  for (const old of event.tasks || []) {
    await db.set('tasks', `${event.id}_${old.id}`, {
      eventId: event.id,
      title: old.title,
      institutionId: event.institutionIds?.includes(old.institutionId) ? old.institutionId : event.hostInstitutionId,
      assigneeId: null,
      assigneeName: '',
      registrationId: null,
      status: old.done ? 'done' : 'todo',
      done: !!old.done,
      doneAt: null,
      dueAt: null,
      updates: [],
      createdBy: user.id,
      createdByName: user.name || '',
      createdAt: Number(String(old.id).replace(/\D/g, '')) || Date.now(),
    }).catch((e) => {
      failed = true
      console.warn('Could not move an old task', e)
    })
  }
  if (!failed) await db.update('events', event.id, { tasks: [] })
}

// ---------- registration (F5) ----------
export async function registerForEvent(user, event, { answers = {}, type = 'individual', teamName = '', teamMembers = '' } = {}) {
  if (!user.approved) throw new Error('err.notApproved')
  if (event.deadline && Date.now() > event.deadline) throw new Error('err.closed')
  const existing = await db.list('registrations', [['eventId', '==', event.id]])
  if (existing.some((r) => r.userId === user.id && r.status !== 'cancelled')) throw new Error('err.already')
  const taken = existing.filter((r) => r.status === 'approved' || r.status === 'pending').length
  const full = event.limit && taken >= event.limit
  const status = full ? 'waitlist' : event.autoApprove ? 'approved' : 'pending'
  const id = newId('r')
  await db.set('registrations', id, {
    eventId: event.id,
    eventTitle: event.title,
    userId: user.id,
    userName: user.name,
    institutionId: user.institutionId,
    type,
    teamName,
    teamMembers,
    answers,
    status,
    qr: `UE-${id}`,
    createdAt: Date.now(),
  })
  return status
}

export async function setRegistrationStatus(reg, status, event) {
  await db.update('registrations', reg.id, { status })
  if (status === 'approved') await notify([reg.userId], 'registration', 'n.regApproved', { title: event.title }, '/tickets')
  if (status === 'rejected') await notify([reg.userId], 'registration', 'n.regRejected', { title: event.title }, `/events/${event.id}`)
}

export async function cancelRegistration(reg, event) {
  await db.update('registrations', reg.id, { status: 'cancelled' })
  // Promote the first person on the waiting list
  if (reg.status === 'approved' || reg.status === 'pending') {
    const regs = await db.list('registrations', [['eventId', '==', event.id]])
    const next = regs.filter((r) => r.status === 'waitlist').sort((a, b) => a.createdAt - b.createdAt)[0]
    if (next) {
      await db.update('registrations', next.id, { status: event.autoApprove ? 'approved' : 'pending' })
      await notify([next.userId], 'registration', 'n.waitlistPromoted', { title: event.title }, '/tickets')
    }
  }
}

// ---------- attendance (F12) ----------
export async function checkIn(reg, by) {
  await db.update('registrations', reg.id, { checkInTime: Date.now(), checkedInBy: by.id })
}
export async function undoCheckIn(reg) {
  await db.update('registrations', reg.id, { checkInTime: null, checkedInBy: null })
}

// ---------- announcements (F6) ----------
export async function postAnnouncement(user, event, translations, pinned = false, { autoTranslate = false } = {}) {
  let tr = translations
  let original = Object.entries(translations).find(([, v]) => v)?.[0] || 'en'
  if (autoTranslate) {
    const res = await translateAll(translations[original], original)
    tr = res.translations
    original = res.original
  }
  await db.add('announcements', {
    eventId: event.id,
    createdBy: user.id,
    authorName: user.name,
    originalLanguage: original,
    text: tr[original],
    translations: tr,
    pinned,
    createdAt: Date.now(),
  })
  const regs = await db.list('registrations', [['eventId', '==', event.id]])
  await notify(
    regs.filter((r) => r.status === 'approved').map((r) => r.userId),
    'announcement',
    'n.announcement',
    { title: event.title },
    `/events/${event.id}?tab=announcements`,
  )
}

// ---------- translated chat (F8) ----------
export async function sendMessage(user, chatId, event, rawText) {
  const text = cleanText(rawText.trim())
  if (!text) return
  const lang = detectLanguage(text)
  // Translation counts against the HOST institution's plan (partners stay free)
  const usage = await getUsage(event.hostInstitutionId)
  const overLimit = usage.translated >= usage.plan.translations
  let translations = { [lang]: text }
  let failed = false
  if (!overLimit) {
    const res = await translateAll(text, lang)
    translations = res.translations
    failed = res.failed
    if (!failed) {
      await db.update('subscriptions', event.hostInstitutionId, { [`usage.${monthKey()}.translated`]: db.increment(1) }).catch(() => {})
    }
  }
  await db.add('messages', {
    chatId,
    eventId: event.id,
    senderId: user.id,
    senderName: user.name,
    senderInstitutionId: user.institutionId,
    originalLanguage: lang,
    text,
    translations,
    translationFailed: failed || overLimit,
    overLimit,
    createdAt: Date.now(),
  })
  return { overLimit, failed }
}

export async function removeMessage(user, msg) {
  await db.update('messages', msg.id, { removed: true, removedBy: user.id })
}

export async function reportMessage(user, msg, reason) {
  await db.update('messages', msg.id, { reportedBy: db.arrayUnion(user.id) })
  await db.add('reports', {
    type: 'message',
    messageId: msg.id,
    chatId: msg.chatId,
    eventId: msg.eventId,
    targetUserId: msg.senderId,
    reporterId: user.id,
    reason,
    status: 'open',
    createdAt: Date.now(),
  })
}

export async function reportUser(user, targetUserId, reason) {
  await db.add('reports', { type: 'user', targetUserId, reporterId: user.id, reason, status: 'open', createdAt: Date.now() })
}

export async function toggleMute(user, targetId) {
  const muted = user.mutedUserIds?.includes(targetId)
  await db.update('users', user.id, { mutedUserIds: muted ? db.arrayRemove(targetId) : db.arrayUnion(targetId) })
}

// ---------- moderation (F16) ----------
export async function resolveReport(admin, report, action) {
  if (action === 'remove' && report.messageId) await db.update('messages', report.messageId, { removed: true, removedBy: admin.id })
  if (action === 'suspend') await setSuspended(admin, { id: report.targetUserId }, true)
  await db.update('reports', report.id, { status: action === 'dismiss' ? 'dismissed' : 'resolved', action, resolvedAt: Date.now() })
  await logAdmin(admin, `report.${action}`, `Report ${report.id}: ${report.reason}`)
}

export async function setSuspended(admin, target, suspended) {
  await db.update('users', target.id, { suspended })
  const u = await db.get('users', target.id)
  await logAdmin(admin, suspended ? 'user.suspend' : 'user.restore', `${suspended ? 'Suspended' : 'Restored'} ${u?.name || target.id}`)
}

export async function postNotice(admin, text) {
  const res = await translateAll(text)
  await db.add('notices', { text, translations: res.translations, active: true, createdAt: Date.now() })
  await logAdmin(admin, 'notice.post', `Posted platform notice: ${text.slice(0, 60)}`)
}

// ---------- teams (F10, F11) ----------
// Tasks given to a team keep a copy of its member list (so members can find their tasks).
// Bring those copies up to date after a team changes.
async function syncTeamTasks(eventId, teams) {
  if (!teams.length) return
  const tasks = await db.list('tasks', [['eventId', '==', eventId]])
  const byId = Object.fromEntries(teams.map((t) => [t.id, t]))
  const ops = tasks
    .filter((x) => x.teamId && byId[x.teamId])
    .filter((x) => JSON.stringify(x.teamMemberIds || []) !== JSON.stringify(byId[x.teamId].memberIds) || x.teamName !== byId[x.teamId].name)
    .map((x) => ({ type: 'update', col: 'tasks', id: x.id, data: { teamMemberIds: byId[x.teamId].memberIds, teamName: byId[x.teamId].name } }))
  if (ops.length) await db.batch(ops)
}

// Saves the teams made by the mixed-team generator. Custom teams stay as they are.
export async function saveTeams(user, event, teams, publish) {
  const old = await db.list('teams', [['eventId', '==', event.id]])
  const { keep, remove } = matchGeneratedTeams(old, teams, () => newId('t_'))
  const saved = keep.map((t) => ({
    id: t.id,
    eventId: event.id,
    kind: 'mixed',
    name: t.name,
    nameIndex: t.nameIndex ?? 0,
    memberIds: t.memberIds,
    scores: t.scores || {},
    createdAt: old.find((o) => o.id === t.id)?.createdAt || Date.now(),
  }))
  await db.batch([
    ...remove.map((id) => ({ type: 'remove', col: 'teams', id })),
    ...saved.map(({ id, ...data }) => ({ type: 'set', col: 'teams', id, data })),
  ])
  await syncTeamTasks(event.id, saved)
  if (!!event.teamsPublished !== !!publish) await db.update('events', event.id, { teamsPublished: !!publish })
  if (publish) {
    const all = [...saved, ...old.filter((o) => o.kind === 'custom')]
    await notify(all.flatMap((t) => t.memberIds), 'team', 'n.teams', { title: event.title }, `/events/${event.id}?tab=teams`)
  }
}

// A team made by hand: a name, an emoji, a colour and the people chosen.
// `allowedIds`: approved participants and coordinators of the event.
export async function saveCustomTeam(user, event, team, allowedIds) {
  const data = buildCustomTeam(team, allowedIds)
  if (team.id) {
    const before = await db.get('teams', team.id)
    await db.update('teams', team.id, data)
    await syncTeamTasks(event.id, [{ id: team.id, ...data }])
    const added = data.memberIds.filter((id) => !before?.memberIds?.includes(id) && id !== user.id)
    if (event.teamsPublished && added.length) await notify(added, 'team', 'n.addedToTeam', { title: event.title, team: data.name }, `/events/${event.id}?tab=teams`)
    return team.id
  }
  const id = newId('t_')
  await db.set('teams', id, { ...data, eventId: event.id, nameIndex: null, scores: {}, createdBy: user.id, createdAt: Date.now() })
  const others = data.memberIds.filter((x) => x !== user.id)
  if (event.teamsPublished && others.length) await notify(others, 'team', 'n.addedToTeam', { title: event.title, team: data.name }, `/events/${event.id}?tab=teams`)
  return id
}

// Tasks given to a deleted team stay (marked "team removed") so nothing is lost
export async function deleteTeam(team) {
  await db.remove('teams', team.id)
}

export async function setTeamScore(team, challengeId, points) {
  await db.update('teams', team.id, { [`scores.${challengeId}`]: Number(points) || 0 })
}

// ---------- feedback (F14) ----------
export async function submitFeedback(reg, answers) {
  // Stored WITHOUT any user id, so answers stay anonymous
  await db.add('feedback', { eventId: reg.eventId, answers, createdAt: Date.now() })
  await db.update('registrations', reg.id, { feedbackGiven: true })
}

// ---------- volunteers (F7) ----------
export async function volunteer(user, event, role) {
  await db.add('volunteers', {
    eventId: event.id,
    userId: user.id,
    userName: user.name,
    institutionId: user.institutionId,
    role,
    createdAt: Date.now(),
  })
}

// ---------- account (F2) ----------
export async function exportMyData(user) {
  const [regs, msgs, notes, tasks] = await Promise.all([
    db.list('registrations', [['userId', '==', user.id]]),
    db.list('messages', [['senderId', '==', user.id]]),
    db.list('notifications', [['userId', '==', user.id]]),
    db.list('tasks', [['assigneeId', '==', user.id]]),
  ])
  return { profile: user, registrations: regs, messages: msgs, notifications: notes, tasks, exportedAt: new Date().toISOString() }
}

export async function deleteMyData(user) {
  const [regs, msgs, notes] = await Promise.all([
    db.list('registrations', [['userId', '==', user.id]]),
    db.list('messages', [['senderId', '==', user.id]]),
    db.list('notifications', [['userId', '==', user.id]]),
  ])
  await db.batch([
    ...regs.map((r) => ({ type: 'remove', col: 'registrations', id: r.id })),
    ...notes.map((n) => ({ type: 'remove', col: 'notifications', id: n.id })),
    // keep the conversation readable for others, but remove the person's name
    ...msgs.map((m) => ({ type: 'update', col: 'messages', id: m.id, data: { senderName: 'Deleted user', senderId: 'deleted' } })),
    { type: 'remove', col: 'users', id: user.id },
  ])
}
