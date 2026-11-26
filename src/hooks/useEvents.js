import { useMemo } from 'react'
import { useCollection } from './useData'
import { isAdmin } from '../lib/api'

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
