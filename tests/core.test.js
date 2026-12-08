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

test('tasks: overdue, sorting, due dates and organiser access candidates', async () => {
  const { isOverdue, sortTasks, dueFromInput, accessCandidates, isMemberOrganiser } = await import('../src/lib/tasks.js')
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
  const event = { memberOrganiserIds: ['u1'] }
  const regs = [
    { id: 'r1', userId: 'u1', userName: 'Nimal', status: 'approved' },
    { id: 'r2', userId: 'u2', userName: 'Kavin', status: 'approved' },
    { id: 'r3', userId: 'u3', userName: 'Aisha', status: 'pending' },
  ]
  assert.deepEqual(accessCandidates(regs, event).map((r) => r.userId), ['u2'])
  assert.equal(isMemberOrganiser(event, { id: 'u1' }), true)
  assert.equal(isMemberOrganiser(event, { id: 'u2' }), false)
  assert.equal(isMemberOrganiser(event, null), false)
})
