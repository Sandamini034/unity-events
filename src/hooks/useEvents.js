import { useMemo } from 'react'
import { useCollection } from './useData'
import { isAdmin } from '../lib/api'
import { personEventRole } from '../lib/roles'
import { uniq } from '../lib/utils'

// Events this user may see: public events + events shared with their institution.
export function useVisibleEvents(user) {
  const admin = isAdmin(user)
  const pub = useCollection('events', admin ? [] : [['audience', '==', 'public']])
  const mine = useCollection('events', [['visibleTo', 'array-contains', user?.institutionId || '-']], {
    enabled: !admin && !!user?.institutionId,
  })
  const data = useMemo(() => {
    const map = {}
    for (const e of [...pub.data, ...mine.data]) map[e.id] = e
    return Object.values(map).sort((a, b) => a.startAt - b.startAt)
  }, [pub.data, mine.data])
  return { data, loading: pub.loading || mine.loading }
}

export function useInstitutionMap() {
  const { data, loading } = useCollection('institutions')
  const map = useMemo(() => Object.fromEntries(data.map((i) => [i.id, i])), [data])
  return { map, list: data, loading }
}

export function useUserMap(where = []) {
  const { data, loading } = useCollection('users', where)
  const map = useMemo(() => Object.fromEntries(data.map((u) => [u.id, u])), [data])
  return { map, list: data, loading }
}

// Everyone who takes part in or runs an event: approved participants, the event's
// coordinators, and the members of the organising institutions (who can be made coordinators).
// people: id -> { id, name, institutionId, preferredLanguage, grade, checkedIn, registered, role }
// role: 'orgAdmin' | 'coordinator' | 'participant' (see lib/roles.js personEventRole)
export function useEventPeople(event, regs = []) {
  const approved = regs.filter((r) => r.status === 'approved')
  const instIds = uniq([...(event?.institutionIds || []), ...approved.map((r) => r.institutionId)].filter(Boolean)).slice(0, 30)
  const { map: users, list, loading } = useUserMap(instIds.length ? [['institutionId', 'in', instIds]] : [['institutionId', '==', '-']])
  const people = useMemo(() => {
    const out = {}
    for (const r of regs) {
      if (r.status !== 'approved' || out[r.userId]) continue
      const u = users[r.userId]
      out[r.userId] = {
        id: r.userId,
        name: r.userName || u?.name || '',
        institutionId: r.institutionId,
        preferredLanguage: u?.preferredLanguage || 'en',
        grade: u?.grade,
        checkedIn: !!r.checkInTime,
        registered: true,
        role: personEventRole(event, u || { id: r.userId }),
      }
    }
    // Coordinators who did not register still belong to the event
    for (const u of list) {
      if (out[u.id] || !event?.institutionIds?.includes(u.institutionId)) continue
      const role = personEventRole(event, u)
      if (role === 'participant') continue
      out[u.id] = { id: u.id, name: u.name, institutionId: u.institutionId, preferredLanguage: u.preferredLanguage || 'en', grade: u.grade, checkedIn: false, registered: false, role }
    }
    return out
  }, [regs, users, list, event])
  // Members of the organising institutions (people who can be made coordinators)
  const members = useMemo(
    () => list.filter((u) => event?.institutionIds?.includes(u.institutionId) && u.approved && !u.suspended).sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [list, event],
  )
  const coordinators = useMemo(() => Object.values(people).filter((p) => p.role !== 'participant').sort((a, b) => (a.name || '').localeCompare(b.name || '')), [people])
  return { people, members, coordinators, users, loading }
}
