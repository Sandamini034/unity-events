// Mixed-team generator (F10).
// Sorts participants by institution and preferred language, then deals them
// into teams one by one, like dealing cards, so every team gets a fair mix.
// It NEVER uses ethnicity or religion; the system does not even store them.

export const TEAM_NAMES = [
  { en: 'Peacocks', si: 'මොණරු', ta: 'மயில்கள்', emoji: '🦚', color: 'from-sky-500 to-indigo-500' },
  { en: 'Elephants', si: 'අලි', ta: 'யானைகள்', emoji: '🐘', color: 'from-slate-500 to-slate-700' },
  { en: 'Leopards', si: 'දිවියන්', ta: 'சிறுத்தைகள்', emoji: '🐆', color: 'from-amber-400 to-orange-500' },
  { en: 'Blue Whales', si: 'නිල් තල්මසුන්', ta: 'நீலத் திமிங்கிலங்கள்', emoji: '🐋', color: 'from-cyan-400 to-blue-600' },
  { en: 'Hornbills', si: 'කෑදැත්තන්', ta: 'இருவாச்சிகள்', emoji: '🐦', color: 'from-rose-400 to-red-500' },
  { en: 'Turtles', si: 'කැස්බෑවන්', ta: 'ஆமைகள்', emoji: '🐢', color: 'from-emerald-400 to-teal-600' },
  { en: 'Lotus', si: 'නෙළුම්', ta: 'தாமரைகள்', emoji: '🪷', color: 'from-pink-400 to-fuchsia-500' },
  { en: 'Kingfishers', si: 'පිළිහුඩුවන්', ta: 'மீன்கொத்திகள்', emoji: '🪶', color: 'from-teal-400 to-cyan-600' },
  { en: 'Fireflies', si: 'කනාමැදිරියන්', ta: 'மின்மினிகள்', emoji: '✨', color: 'from-yellow-400 to-amber-500' },
  { en: 'Butterflies', si: 'සමනලුන්', ta: 'வண்ணத்துப்பூச்சிகள்', emoji: '🦋', color: 'from-violet-500 to-purple-600' },
  { en: 'Dolphins', si: 'ඩොල්ෆින්', ta: 'டால்பின்கள்', emoji: '🐬', color: 'from-blue-400 to-sky-600' },
  { en: 'Mangoes', si: 'අඹ', ta: 'மாம்பழங்கள்', emoji: '🥭', color: 'from-orange-400 to-yellow-500' },
]

/**
 * @param {Array<{id, institutionId, preferredLanguage, grade?, skill?}>} people
 * @param {{ teamCount?: number, teamSize?: number, balanceBy?: 'none'|'grade'|'skill' }} opts
 * @returns {Array<{ name, memberIds: string[] }>}
 */
export function generateMixedTeams(people, { teamCount, teamSize, balanceBy = 'none' } = {}) {
  const n = Math.max(
    1,
    Math.min(people.length || 1, teamCount || Math.ceil(people.length / Math.max(1, teamSize || 4))),
  )

  // 1. Group by institution, then sort inside each group by language
  //    (and optionally grade/skill), so dealing spreads every group evenly.
  const byInst = {}
  for (const p of people) (byInst[p.institutionId || 'none'] ||= []).push(p)
  const groups = Object.values(byInst)
    .map((g) =>
      g.sort((a, b) => {
        const l = (a.preferredLanguage || '').localeCompare(b.preferredLanguage || '')
        if (l !== 0) return l
        if (balanceBy === 'grade') return gradeNum(a.grade) - gradeNum(b.grade)
        if (balanceBy === 'skill') return (b.skill || 0) - (a.skill || 0)
        return Math.random() - 0.5
      }),
    )
    .sort((a, b) => b.length - a.length)

  const ordered = groups.flat()

  // 2. Deal like cards: 0,1,2,...,n-1,0,1,2...
  const teams = Array.from({ length: n }, (_, i) => ({
    name: TEAM_NAMES[i % TEAM_NAMES.length].en + (i >= TEAM_NAMES.length ? ` ${Math.floor(i / TEAM_NAMES.length) + 1}` : ''),
    nameIndex: i % TEAM_NAMES.length,
    memberIds: [],
  }))
  ordered.forEach((p, i) => teams[i % n].memberIds.push(p.id))
  return teams
}

function gradeNum(g) {
  const m = String(g || '').match(/\d+/)
  return m ? Number(m[0]) : 0
}

// ---------- custom teams ----------
// Coordinators can also make teams by hand: any name, an emoji and a colour, and the
// people they choose (approved participants and the event's coordinators).
export const CUSTOM_EMOJIS = ['⭐', '🎨', '🎤', '📣', '🧰', '🍛', '🎪', '📸', '🌱', '🏆', '🎶', '🤝']
export const CUSTOM_COLORS = [
  'from-violet-500 to-fuchsia-500',
  'from-sky-500 to-indigo-500',
  'from-emerald-400 to-teal-600',
  'from-orange-400 to-pink-500',
  'from-rose-400 to-red-500',
  'from-amber-400 to-orange-500',
  'from-cyan-400 to-blue-600',
  'from-lime-400 to-emerald-500',
]

export const isCustomTeam = (team) => team?.kind === 'custom'

// Name, emoji and colour of any team. Generated teams use the animal names (in every
// language); custom teams use what the coordinator typed.
export function teamMeta(team) {
  if (isCustomTeam(team)) {
    const name = team.name || 'Team'
    return { en: name, si: name, ta: name, emoji: team.emoji || CUSTOM_EMOJIS[0], color: team.color || CUSTOM_COLORS[0] }
  }
  return TEAM_NAMES[team?.nameIndex] || (team?.name ? { en: team.name, si: team.name, ta: team.name, emoji: '👥', color: CUSTOM_COLORS[1] } : TEAM_NAMES[0])
}

// Checks a custom team before it is saved. `allowedIds`: the people who may be in a team.
export function buildCustomTeam({ name, emoji, color, memberIds = [] }, allowedIds) {
  const text = (name || '').trim().slice(0, 40)
  if (!text) throw new Error('err.teamName')
  const members = [...new Set(memberIds)].filter((id) => !allowedIds || allowedIds.includes(id))
  if (!members.length) throw new Error('err.teamMembers')
  return {
    kind: 'custom',
    name: text,
    emoji: CUSTOM_EMOJIS.includes(emoji) ? emoji : CUSTOM_EMOJIS[0],
    color: CUSTOM_COLORS.includes(color) ? color : CUSTOM_COLORS[0],
    memberIds: members,
  }
}

// Saving newly generated teams keeps the id of the old team with the same name, so tasks
// given to "Peacocks" stay with Peacocks. Custom teams are never touched by the generator.
// Returns { keep: [{ id, ...team }], remove: [ids] }
export function matchGeneratedTeams(oldTeams, newTeams, newId) {
  const old = oldTeams.filter((t) => !isCustomTeam(t))
  const keep = newTeams.map((t) => ({ ...t, id: t.id || old.find((o) => o.nameIndex === t.nameIndex)?.id || newId() }))
  const kept = new Set(keep.map((t) => t.id))
  return { keep, remove: old.filter((o) => !kept.has(o.id)).map((o) => o.id) }
}

// How mixed is a team? Used for the badge on each team card.
export function mixScore(memberIds, peopleById) {
  const members = memberIds.map((id) => peopleById[id]).filter(Boolean)
  const insts = new Set(members.map((m) => m.institutionId))
  const langs = new Set(members.map((m) => m.preferredLanguage))
  return { institutions: insts.size, languages: langs.size, size: members.length }
}
