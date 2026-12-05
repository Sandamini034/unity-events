import { useEffect, useState } from 'react'
import { db } from '../lib/db'

// Live list of documents. `where` is an array of [field, op, value].
// Pass `null` as the collection name to skip the query.
export function useCollection(name, where = [], { sort, enabled = true } = {}) {
  const key = JSON.stringify([name, where, enabled])
  const [state, setState] = useState({ data: [], loading: true })

  useEffect(() => {
    if (!name || !enabled) {
      setState({ data: [], loading: false })
      return
    }
    setState((s) => ({ ...s, loading: true }))
    const unsub = db.subscribe(name, where, (rows) => setState({ data: rows, loading: false }))
    return () => unsub && unsub()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const data = sort ? [...state.data].sort(sort) : state.data
  return { data, loading: state.loading }
}

export function useDoc(name, id) {
  const [state, setState] = useState({ data: null, loading: true, key: null })
  const key = `${name}/${id}`
  useEffect(() => {
    if (!name || !id) {
      setState({ data: null, loading: false, key })
      return
    }
    const unsub = db.subscribeDoc(name, id, (d) => setState({ data: d, loading: false, key }))
    return () => unsub && unsub()
  }, [name, id, key])
  // While the id is changing, report "loading" instead of the previous document
  if (state.key !== key) return { data: null, loading: !!(name && id) }
  return { data: state.data, loading: state.loading }
}

// Map of id -> doc for a whole (small) collection
export function useLookup(name, where = []) {
  const { data, loading } = useCollection(name, where)
  const map = {}
  for (const d of data) map[d.id] = d
  return { map, list: data, loading }
}

export function useOnline() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}
