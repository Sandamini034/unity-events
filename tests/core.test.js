// Unit tests for the parts of UnityEvents that do not need a browser.
// Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateMixedTeams, mixScore } from '../src/lib/teams.js'
import { containsBadWords, cleanText } from '../src/lib/moderation.js'
import { planOf, usageLevel, PLANS } from '../src/lib/plans.js'
import en from '../src/i18n/en.js'
import si from '../src/i18n/si.js'
import ta from '../src/i18n/ta.js'

// 12 people from 3 institutions who prefer 3 different languages
const people = []
const insts = ['galle', 'jaffna', 'batti']
const langs = ['si', 'ta', 'en']
for (let i = 0; i < 12; i++) people.push({ id: `p${i}`, institutionId: insts[i % 3], preferredLanguage: langs[Math.floor(i / 4) % 3] })
const byId = Object.fromEntries(people.map((p) => [p.id, p]))

test('mixed teams: everyone is placed exactly once', () => {
  const teams = generateMixedTeams(people, { teamCount: 3 })
  const ids = teams.flatMap((t) => t.memberIds).sort()
  assert.deepEqual(ids, people.map((p) => p.id).sort())
})

test('mixed teams: sizes differ by at most one', () => {
  const teams = generateMixedTeams(people.slice(0, 11), { teamCount: 3 })
  const sizes = teams.map((t) => t.memberIds.length)
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1)
})

test('mixed teams: every team mixes institutions and languages', () => {
  for (let run = 0; run < 20; run++) {
    for (const t of generateMixedTeams(people, { teamCount: 3 })) {
      const s = mixScore(t.memberIds, byId)
      assert.ok(s.institutions >= 2, `team ${t.name} has only ${s.institutions} institution(s)`)
      assert.ok(s.languages >= 2, `team ${t.name} has only ${s.languages} language(s)`)
    }
  }
})

test('mixed teams: team size option works', () => {
  const teams = generateMixedTeams(people, { teamSize: 4 })
  assert.equal(teams.length, 3)
})

test('word filter catches bad words but not normal text', () => {
  assert.equal(containsBadWords('See you at the ground tomorrow!'), false)
  assert.equal(containsBadWords('this is shit'), true)
  assert.equal(cleanText('this is shit'), 'this is ••••')
  // word boundaries: no false positive inside a longer word
  assert.equal(containsBadWords('Scunthorpe shitake mushrooms'.replace('shitake', 'shiitake')), false)
})

test('plans: unknown subscription falls back to Free', () => {
  assert.equal(planOf(undefined).id, 'free')
  assert.equal(planOf({ plan: 'pro' }).reports, true)
  assert.equal(PLANS.free.reports, false)
})

test('plans: usage warning at 80% and full at 100%', () => {
  assert.equal(usageLevel(10, 100).level, 'ok')
  assert.equal(usageLevel(80, 100).level, 'warn')
  assert.equal(usageLevel(100, 100).level, 'full')
  assert.equal(usageLevel(5000, Infinity).level, 'ok')
})

const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join()
for (const [name, dict] of [['Sinhala', si], ['Tamil', ta]]) {
  test(`${name} has every English key with the same placeholders`, () => {
    const missing = Object.keys(en).filter((k) => !(k in dict))
    assert.deepEqual(missing, [])
    const wrong = Object.keys(en).filter((k) => vars(en[k]) !== vars(dict[k]))
    assert.deepEqual(wrong, [])
  })
}

test('demo mode has exactly one login, a platform admin', async () => {
  const { buildSeed, DEMO_LOGIN } = await import('../src/lib/seed.js')
  const s = buildSeed()
  const logins = Object.entries(s._accounts)
  assert.equal(logins.length, 1)
  const [uid, acc] = logins[0]
  assert.equal(acc.email, DEMO_LOGIN.email)
  assert.equal(s.users[uid].role, 'admin')
  assert.equal(s.users[uid].approved, true)
})

test('demo mode starts with no sample data', async () => {
  const { buildSeed, COLLECTIONS } = await import('../src/lib/seed.js')
  const s = buildSeed()
  for (const name of COLLECTIONS) {
    const docs = Object.keys(s[name])
    if (name === 'users') assert.deepEqual(docs, Object.keys(s._accounts), 'only the demo login has a profile')
    else assert.deepEqual(docs, [], `${name} should start empty`)
  }
  const [uid] = Object.keys(s._accounts)
  assert.equal(s.users[uid].institutionId, null)
})

test('tasks: only approved registrations can be given a task, once per person', async () => {
  const { assignableRegs } = await import('../src/lib/tasks.js')
  const regs = [
    { id: 'r1', userId: 'u1', userName: 'Nimal', status: 'approved' },
    { id: 'r2', userId: 'u2', userName: 'Aisha', status: 'pending' },
    { id: 'r3', userId: 'u3', userName: 'Kavin', status: 'approved' },
    { id: 'r4', userId: 'u1', userName: 'Nimal', status: 'approved' },
    { id: 'r5', userId: 'u5', userName: 'Saman', status: 'waitlist' },
  ]
  assert.deepEqual(assignableRegs(regs).map((r) => r.id), ['r3', 'r1'])
})

test('tasks: a task goes to an organising institution or an approved participant', async () => {
  const { buildTask } = await import('../src/lib/tasks.js')
  const event = { id: 'e1', institutionIds: ['A', 'B'] }
  const user = { id: 'org1' }
  const regs = [
    { id: 'r1', eventId: 'e1', userId: 'u1', userName: 'Nimal', status: 'approved' },
    { id: 'r2', eventId: 'e1', userId: 'u2', userName: 'Aisha', status: 'pending' },
    { id: 'r3', eventId: 'e2', userId: 'u3', userName: 'Kavin', status: 'approved' },
  ]
  const inst = buildTask(event, user, { title: '  Bring chairs ', assignTo: 'inst:B', regs })
  assert.equal(inst.title, 'Bring chairs')
  assert.equal(inst.institutionId, 'B')
  assert.equal(inst.assigneeId, null)
  const person = buildTask(event, user, { title: 'Hand out water', assignTo: 'reg:r1', regs })
  assert.deepEqual([person.assigneeId, person.assigneeName, person.registrationId, person.institutionId], ['u1', 'Nimal', 'r1', null])
  assert.throws(() => buildTask(event, user, { title: 'x', assignTo: 'reg:r2', regs }), /err.taskAssignee/)
  assert.throws(() => buildTask(event, user, { title: 'x', assignTo: 'reg:r3', regs }), /err.taskAssignee/)
  assert.throws(() => buildTask(event, user, { title: 'x', assignTo: 'inst:C', regs }), /err.taskAssignee/)
  assert.throws(() => buildTask(event, user, { title: '   ', assignTo: 'inst:A', regs }), /err.taskTitle/)
})

test('tasks: participants post updates; status and done stay in step', async () => {
  const { buildTask, buildUpdate, applyUpdate, statusOf } = await import('../src/lib/tasks.js')
  const event = { id: 'e1', institutionIds: ['A'] }
  const regs = [{ id: 'r1', eventId: 'e1', userId: 'u1', userName: 'Nimal', status: 'approved' }]
  const task = { id: 't1', ...buildTask(event, { id: 'org1', name: 'Kamal' }, { title: 'Water', assignTo: 'reg:r1', regs, dueAt: 123 }) }
  assert.deepEqual([task.status, task.dueAt, task.createdByName, task.updates], ['todo', 123, 'Kamal', []])
  const nimal = { id: 'u1', name: 'Nimal' }
  const u1 = buildUpdate(nimal, { status: 'doing', text: '  Bought 40 bottles  ' })
  assert.deepEqual([u1.by, u1.status, u1.text], ['u1', 'doing', 'Bought 40 bottles'])
  const p1 = applyUpdate(task, u1)
  assert.equal(p1.updates.length, 1)
  assert.deepEqual([p1.status, p1.done, p1.doneAt], ['doing', false, null])
  const p2 = applyUpdate({ ...task, ...p1 }, buildUpdate(nimal, { status: 'done' }))
  assert.deepEqual([p2.status, p2.done, p2.updates.length], ['done', true, 2])
  assert.ok(p2.doneAt > 0)
  // a note on its own keeps the status
  const p3 = applyUpdate({ ...task, ...p2 }, buildUpdate(nimal, { text: 'All handed out' }))
  assert.equal('status' in p3, false)
  assert.throws(() => buildUpdate(nimal, { text: '   ' }), /err.taskUpdate/)
  assert.throws(() => buildUpdate(nimal, { status: 'lost' }), /err.taskUpdate/)
  assert.equal(statusOf({ done: true }), 'done')
  assert.equal(statusOf({}), 'todo')
})

test('tasks: overdue, sorting and due dates', async () => {
  const { isOverdue, sortTasks, dueFromInput } = await import('../src/lib/tasks.js')
  const now = Date.now()
  assert.equal(isOverdue({ dueAt: now - 1000, status: 'todo' }, now), true)
  assert.equal(isOverdue({ dueAt: now - 1000, status: 'done' }, now), false)
  assert.equal(isOverdue({ status: 'todo' }, now), false)
  const list = [
    { id: 'a', status: 'done', doneAt: 5, createdAt: 1 },
    { id: 'b', status: 'todo', createdAt: 2 },
    { id: 'c', status: 'doing', dueAt: 50, createdAt: 3 },
    { id: 'd', status: 'todo', dueAt: 10, createdAt: 4 },
    { id: 'e', status: 'done', doneAt: 9, createdAt: 5 },
  ]
  assert.deepEqual(sortTasks(list).map((x) => x.id), ['d', 'c', 'b', 'e', 'a'])
  const due = new Date(dueFromInput('2026-12-20'))
  assert.deepEqual([due.getFullYear(), due.getMonth(), due.getDate(), due.getHours()], [2026, 11, 20, 23])
  assert.equal(dueFromInput(''), null)
})

test('tasks: a task can go to a team or a coordinator; team members see it as theirs', async () => {
  const { buildTask, isMyTask } = await import('../src/lib/tasks.js')
  const event = { id: 'e1', institutionIds: ['A'] }
  const teams = [
    { id: 't1', eventId: 'e1', name: 'Decoration team', kind: 'custom', memberIds: ['u1', 'u2'] },
    { id: 't2', eventId: 'e9', name: 'Other event', memberIds: ['u3'] },
    { id: 't3', eventId: 'e1', name: 'Empty', memberIds: [] },
  ]
  const team = buildTask(event, { id: 'c1' }, { title: 'Hang flags', assignTo: 'team:t1', teams })
  assert.deepEqual([team.teamId, team.teamName, team.teamMemberIds, team.assigneeId, team.institutionId], ['t1', 'Decoration team', ['u1', 'u2'], null, null])
  assert.equal(isMyTask(team, 'u2'), true)
  assert.equal(isMyTask(team, 'u3'), false)
  assert.throws(() => buildTask(event, { id: 'c1' }, { title: 'x', assignTo: 'team:t2', teams }), /err.taskAssignee/)
  assert.throws(() => buildTask(event, { id: 'c1' }, { title: 'x', assignTo: 'team:t3', teams }), /err.taskAssignee/)
  const coordinators = [{ id: 'c2', name: 'Kasun' }]
  const coord = buildTask(event, { id: 'c1' }, { title: 'Book the hall', assignTo: 'user:c2', coordinators })
  assert.deepEqual([coord.assigneeId, coord.assigneeName, coord.registrationId, coord.teamId], ['c2', 'Kasun', null, null])
  assert.equal(isMyTask(coord, 'c2'), true)
  assert.throws(() => buildTask(event, { id: 'c1' }, { title: 'x', assignTo: 'user:u9', coordinators }), /err.taskAssignee/)
})

test('roles: institution admin and member, with older role names moved over', async () => {
  const { roleOf, isOrgAdmin, canCreateEvents, hasLegacyRole } = await import('../src/lib/roles.js')
  const admin = { id: 'a', role: 'orgAdmin', institutionId: 'A', approved: true }
  const member = { id: 'm', role: 'member', institutionId: 'A', approved: true }
  assert.equal(isOrgAdmin(admin), true)
  assert.equal(canCreateEvents(admin), true)
  assert.equal(isOrgAdmin(member), false)
  assert.equal(canCreateEvents(member), false, 'members cannot create events')
  assert.equal(isOrgAdmin({ ...admin, suspended: true }), false)
  assert.equal(isOrgAdmin({ ...admin, institutionId: null }), false)
  // A platform admin who belongs to an institution is also its admin
  assert.equal(isOrgAdmin({ id: 'p', role: 'admin', institutionId: 'A', approved: true }), true)
  assert.equal(isOrgAdmin({ id: 'p', role: 'admin', institutionId: null }), false)
  // Older names
  assert.deepEqual(['coordinator', 'organiser', 'participant', 'admin', 'member'].map((role) => roleOf({ role })), ['orgAdmin', 'member', 'member', 'admin', 'member'])
  assert.equal(canCreateEvents({ id: 'o', role: 'organiser', institutionId: 'A', approved: true }), false, 'old organisers become members')
  assert.equal(isOrgAdmin({ id: 'c', role: 'coordinator', institutionId: 'A', approved: true }), true)
  assert.equal(hasLegacyRole({ role: 'coordinator' }), true)
  assert.equal(hasLegacyRole({ role: 'orgAdmin' }), false)
})

test('roles: event coordinators are separate for every event', async () => {
  const { coordinatorReason, isEventCoordinator, isLeadCoordinator, personEventRole, canBeCoordinator } = await import('../src/lib/roles.js')
  const e1 = { id: 'e1', hostInstitutionId: 'A', institutionIds: ['A', 'B'], coordinatorIds: ['adminA', 'm1'], createdBy: 'adminA' }
  const e2 = { id: 'e2', hostInstitutionId: 'A', institutionIds: ['A'], coordinatorIds: ['adminA'], createdBy: 'adminA' }
  const adminA = { id: 'adminA', role: 'orgAdmin', institutionId: 'A', approved: true }
  const adminB = { id: 'adminB', role: 'orgAdmin', institutionId: 'B', approved: true }
  const m1 = { id: 'm1', role: 'member', institutionId: 'A', approved: true }
  const m2 = { id: 'm2', role: 'member', institutionId: 'A', approved: true }
  const outsider = { id: 'x', role: 'member', institutionId: 'C', approved: true }
  // m1 coordinates e1 but is only a participant in e2
  assert.equal(isEventCoordinator(e1, m1), true)
  assert.equal(isEventCoordinator(e2, m1), false)
  assert.equal(coordinatorReason(e1, m1), 'granted')
  assert.equal(coordinatorReason(e1, adminA), 'orgAdmin')
  assert.equal(coordinatorReason(e1, adminB), 'orgAdmin', 'admins of a partner institution coordinate too')
  assert.equal(coordinatorReason(e2, adminB), null)
  assert.equal(coordinatorReason(e1, { id: 'p', role: 'admin' }), 'platform')
  assert.equal(isEventCoordinator(e1, m2), false)
  assert.equal(isEventCoordinator(e1, { ...m1, suspended: true }), false)
  assert.equal(isLeadCoordinator(e1, m1), true)
  assert.equal(isLeadCoordinator(e1, adminB), false)
  assert.deepEqual([adminA, m1, m2, outsider].map((p) => personEventRole(e1, p)), ['orgAdmin', 'coordinator', 'participant', 'participant'])
  assert.equal(canBeCoordinator(e1, m2), true)
  assert.equal(canBeCoordinator(e1, outsider), false, 'only members of the organising institutions')
})

test('roles: older events move to coordinatorIds; partners approve their own people', async () => {
  const { coordinatorMigration, grantedCoordinatorIds, isEventCoordinator, canApproveRegistration } = await import('../src/lib/roles.js')
  const old = { id: 'e', hostInstitutionId: 'A', institutionIds: ['A', 'B'], createdBy: 'o1', memberOrganiserIds: ['m1'] }
  assert.deepEqual(grantedCoordinatorIds(old), ['o1', 'm1'])
  assert.equal(isEventCoordinator(old, { id: 'o1', role: 'organiser', institutionId: 'A', approved: true }), true, 'the creator of an older event keeps it')
  assert.deepEqual(coordinatorMigration(old), { coordinatorIds: ['o1', 'm1'], memberOrganiserIds: [] })
  assert.equal(coordinatorMigration({ ...old, coordinatorIds: ['o1', 'm1'], memberOrganiserIds: [] }), null)
  const ev = { ...old, coordinatorIds: ['cA', 'cB'], memberOrganiserIds: [] }
  const cA = { id: 'cA', role: 'member', institutionId: 'A', approved: true }
  const cB = { id: 'cB', role: 'member', institutionId: 'B', approved: true }
  const reg = (institutionId) => ({ institutionId })
  assert.equal(canApproveRegistration(ev, cA, reg('A')), true)
  assert.equal(canApproveRegistration(ev, cA, reg('C')), true, 'the lead approves people from invited institutions')
  assert.equal(canApproveRegistration(ev, cA, reg('B')), false, 'a partner approves its own people')
  assert.equal(canApproveRegistration(ev, cB, reg('B')), true)
  assert.equal(canApproveRegistration(ev, cB, reg('C')), false)
  assert.equal(canApproveRegistration(ev, { id: 'p', role: 'admin' }, reg('B')), true)
})

test('custom teams: name and members are required; generated teams keep their ids', async () => {
  const { buildCustomTeam, teamMeta, matchGeneratedTeams, CUSTOM_EMOJIS } = await import('../src/lib/teams.js')
  const t = buildCustomTeam({ name: '  Food team ', emoji: '🍛', color: 'nope', memberIds: ['u1', 'u1', 'u2', 'stranger'] }, ['u1', 'u2'])
  assert.deepEqual([t.kind, t.name, t.emoji, t.memberIds], ['custom', 'Food team', '🍛', ['u1', 'u2']])
  assert.ok(t.color.startsWith('from-'))
  assert.throws(() => buildCustomTeam({ name: ' ', memberIds: ['u1'] }), /err.teamName/)
  assert.throws(() => buildCustomTeam({ name: 'A', memberIds: ['stranger'] }, ['u1']), /err.teamMembers/)
  assert.equal(teamMeta(t).en, 'Food team')
  assert.equal(teamMeta({ ...t, emoji: undefined }).emoji, CUSTOM_EMOJIS[0])
  assert.equal(teamMeta({ nameIndex: 1 }).en, 'Elephants')
  // Shuffling again keeps the id of the team with the same name, and never touches custom teams
  const old = [{ id: 'old0', nameIndex: 0 }, { id: 'old1', nameIndex: 1 }, { id: 'old2', nameIndex: 2 }, { id: 'c1', kind: 'custom', name: 'Food' }]
  let n = 0
  const { keep, remove } = matchGeneratedTeams(old, [{ nameIndex: 0, memberIds: [] }, { nameIndex: 1, memberIds: [] }], () => `new${n++}`)
  assert.deepEqual(keep.map((x) => x.id), ['old0', 'old1'])
  assert.deepEqual(remove, ['old2'])
})
