// Event tasks (F4): small helpers that do not touch the database, so they can be unit tested.
//
// A task is given either to one of the event's organising institutions or to one
// person whose registration for the event is approved. Only the event's organisers
// create, assign and delete tasks; the person a task is given to can only see it
// and mark it done (see firestore.rules → /tasks).

// People who can be given a task: approved registrations, one entry per person, A to Z
export function assignableRegs(regs = []) {
  const seen = new Set()
  return regs
    .filter((r) => r.status === 'approved' && r.userId && !seen.has(r.userId) && seen.add(r.userId))
    .sort((a, b) => (a.userName || '').localeCompare(b.userName || ''))
}

// `assignTo` is "inst:<institutionId>" or "reg:<registrationId>"
export function buildTask(event, user, { title, assignTo, regs = [] }) {
  const text = (title || '').trim()
  if (!text) throw new Error('err.taskTitle')
  const [kind, id] = String(assignTo || '').split(':')
  const base = { eventId: event.id, title: text, done: false, doneAt: null, createdBy: user.id, createdAt: Date.now() }
  if (kind === 'inst' && event.institutionIds?.includes(id)) {
    return { ...base, institutionId: id, assigneeId: null, assigneeName: '', registrationId: null }
  }
  if (kind === 'reg') {
    const reg = regs.find((r) => r.id === id)
    if (reg && reg.eventId === event.id && reg.status === 'approved') {
      return { ...base, institutionId: null, assigneeId: reg.userId, assigneeName: reg.userName || '', registrationId: reg.id }
    }
  }
  throw new Error('err.taskAssignee')
}

export const byCreated = (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
