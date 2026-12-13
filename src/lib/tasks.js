// Event tasks (F4): small helpers that do not touch the database, so they can be unit tested.
//
// Who can do what (also enforced by firestore.rules → /tasks):
// - The event's coordinators (see lib/roles.js) add, assign and delete tasks.
// - A task goes to one of the organising institutions, to a team of the event, to one
//   person whose registration is approved, or to one of the event's coordinators.
// - The person a task is given to (or every member of the team) only sees their own tasks,
//   changes their status and posts updates on them. They cannot add or assign tasks.
export const TASK_STATUSES = ['todo', 'doing', 'done']

// Older tasks only had a done flag
export const statusOf = (task) => (TASK_STATUSES.includes(task?.status) ? task.status : task?.done ? 'done' : 'todo')

export const isOverdue = (task, now = Date.now()) => !!task.dueAt && statusOf(task) !== 'done' && task.dueAt < now

// People who can be given a task: approved registrations, one entry per person, A to Z
export function assignableRegs(regs = []) {
  const seen = new Set()
  return regs
    .filter((r) => r.status === 'approved' && r.userId && !seen.has(r.userId) && seen.add(r.userId))
    .sort((a, b) => (a.userName || '').localeCompare(b.userName || ''))
}

// Is this task for this person (given to them, or to a team they are in)?
export const isMyTask = (task, userId) => !!userId && (task.assigneeId === userId || !!task.teamMemberIds?.includes(userId))

// A date from <input type="date"> means "by the end of that day"
export function dueFromInput(value) {
  if (!value) return null
  const d = new Date(`${value}T23:59:00`)
  return Number.isNaN(d.getTime()) ? null : d.getTime()
}

// `assignTo` is "inst:<institutionId>", "team:<teamId>", "reg:<registrationId>" or "user:<userId>".
// `teams`: the event's teams. `coordinators`: [{ id, name }] people who coordinate the event.
export function buildTask(event, user, { title, assignTo, regs = [], teams = [], coordinators = [], dueAt = null }) {
  const text = (title || '').trim()
  if (!text) throw new Error('err.taskTitle')
  const [kind, id] = String(assignTo || '').split(':')
  const base = {
    eventId: event.id,
    title: text,
    status: 'todo',
    done: false,
    doneAt: null,
    dueAt: dueAt || null,
    updates: [],
    createdBy: user.id,
    createdByName: user.name || '',
    createdAt: Date.now(),
  }
  const nobody = { institutionId: null, assigneeId: null, assigneeName: '', registrationId: null, teamId: null, teamName: '', teamMemberIds: [] }
  if (kind === 'inst' && event.institutionIds?.includes(id)) {
    return { ...base, ...nobody, institutionId: id }
  }
  if (kind === 'team') {
    const team = teams.find((x) => x.id === id)
    if (team && team.eventId === event.id && team.memberIds?.length) {
      return { ...base, ...nobody, teamId: team.id, teamName: team.name || '', teamMemberIds: [...team.memberIds] }
    }
  }
  if (kind === 'reg') {
    const reg = regs.find((r) => r.id === id)
    if (reg && reg.eventId === event.id && reg.status === 'approved') {
      return { ...base, ...nobody, assigneeId: reg.userId, assigneeName: reg.userName || '', registrationId: reg.id }
    }
  }
  if (kind === 'user') {
    const person = coordinators.find((p) => p.id === id)
    if (person) return { ...base, ...nobody, assigneeId: person.id, assigneeName: person.name || '' }
  }
  throw new Error('err.taskAssignee')
}

// One entry in a task's list of updates: a new status, a note, or both
export function buildUpdate(user, { status = null, text = '' } = {}) {
  const note = (text || '').trim().slice(0, 500)
  const next = TASK_STATUSES.includes(status) ? status : null
  if (!note && !next) throw new Error('err.taskUpdate')
  return { by: user.id, name: user.name || '', status: next, text: note, at: Date.now() }
}

// The changes to save on a task when an update is posted
export function applyUpdate(task, update) {
  const patch = { updates: [...(task.updates || []), update], updatedAt: update.at }
  if (update.status) Object.assign(patch, { status: update.status, done: update.status === 'done', doneAt: update.status === 'done' ? update.at : null })
  return patch
}

export const byCreated = (a, b) => (a.createdAt || 0) - (b.createdAt || 0)

// Open tasks first (soonest due date first), then finished ones (latest first)
export function sortTasks(tasks) {
  const open = tasks.filter((x) => statusOf(x) !== 'done').sort((a, b) => (a.dueAt || Infinity) - (b.dueAt || Infinity) || byCreated(a, b))
  const done = tasks.filter((x) => statusOf(x) === 'done').sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0))
  return [...open, ...done]
}
