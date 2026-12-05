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
