// Who can do what in UnityEvents. Small helpers that do not touch the database,
// so they can be unit tested. firestore.rules enforces the same rules on the server.
//
// Institution roles (stored in users/{id}.role):
//   'orgAdmin' – runs the institution: approves members, makes other members admins,
//                and is the only one who can create events.
//   'member'   – belongs to the institution. Takes part in events and can be made the
//                coordinator of an event, one event at a time.
//   'admin'    – platform admin (the whole site). One who belongs to an institution is
//                also an admin of that institution.
// Older accounts may still say 'coordinator' (now 'orgAdmin') or 'organiser' / 'participant'
// (now 'member'). They are moved to the new names when the person signs in.
//
// Event roles (separate for every event, so a person can coordinate one event and take
// part in another):
//   coordinator – edits the event, approves registrations, checks people in, makes teams,
//                 adds and assigns tasks and changes other people's event role.
//                 The admins of the organising institutions always are. Anyone else is listed
//                 in event.coordinatorIds (they must belong to an organising institution).
//   participant – registered for the event. Does the tasks given to them (or to their team).

export const ORG_ROLES = ['orgAdmin', 'member']
export const LEGACY_ROLES = { coordinator: 'orgAdmin', organiser: 'member', participant: 'member' }

// The role with older names moved to the new ones
export const roleOf = (u) => (u?.role ? LEGACY_ROLES[u.role] || u.role : null)
export const hasLegacyRole = (u) => !!u?.role && u.role in LEGACY_ROLES

export const isPlatformAdmin = (u) => u?.role === 'admin'

// An admin of their institution (a platform admin who belongs to one counts too)
export function isOrgAdmin(u) {
  if (!u || u.suspended || !u.institutionId) return false
  if (isPlatformAdmin(u)) return true
  return roleOf(u) === 'orgAdmin' && !!u.approved
}
export const isOrgAdminOf = (u, institutionId) => !!institutionId && isOrgAdmin(u) && u.institutionId === institutionId

// Only institution admins create events
export const canCreateEvents = (u) => isOrgAdmin(u)

// ---------- event roles ----------

// People given the coordinator role for this event. Events made before event roles
// existed are moved over: their creator and the members who had "organiser access".
export function grantedCoordinatorIds(event) {
  if (!event) return []
  const ids = [...(event.coordinatorIds || []), ...(event.memberOrganiserIds || [])]
  if (!Array.isArray(event.coordinatorIds) && event.createdBy) ids.unshift(event.createdBy)
  return [...new Set(ids)]
}

// Why this person coordinates the event: 'platform', 'orgAdmin', 'granted', or null
export function coordinatorReason(event, user) {
  if (!event || !user || user.suspended) return null
  if (isPlatformAdmin(user)) return 'platform'
  if (isOrgAdmin(user) && event.institutionIds?.includes(user.institutionId)) return 'orgAdmin'
  if (grantedCoordinatorIds(event).includes(user.id)) return 'granted'
  return null
}
export const isEventCoordinator = (event, user) => !!coordinatorReason(event, user)

// A coordinator from the lead (host) institution. They also invite or remove partner institutions.
export const isLeadCoordinator = (event, user) =>
  isPlatformAdmin(user) || (isEventCoordinator(event, user) && user.institutionId === event?.hostInstitutionId)

// Only people from the organising institutions can be made coordinators
export const canBeCoordinator = (event, person) => !!person?.institutionId && !!event?.institutionIds?.includes(person.institutionId)

// The event role of someone else (a user document), as shown on the Participants tab:
// 'orgAdmin' (coordinator because they run an organising institution, cannot be changed here),
// 'coordinator' (given for this event) or 'participant'
export function personEventRole(event, person) {
  if (!person) return 'participant'
  if (isOrgAdmin(person) && event?.institutionIds?.includes(person.institutionId)) return 'orgAdmin'
  if (grantedCoordinatorIds(event).includes(person.id)) return 'coordinator'
  return 'participant'
}

// Each institution approves its own people. Coordinators from the lead institution also
// approve people from institutions that are not organising the event. Platform admins approve anyone.
export function canApproveRegistration(event, user, reg) {
  if (isPlatformAdmin(user)) return true
  if (!isEventCoordinator(event, user)) return false
  if (reg.institutionId === user.institutionId) return true
  return user.institutionId === event.hostInstitutionId && !event.institutionIds?.includes(reg.institutionId)
}

// The changes that move an older event to event roles, or null if there is nothing to move
export function coordinatorMigration(event) {
  if (!event) return null
  if (Array.isArray(event.coordinatorIds) && !event.memberOrganiserIds?.length) return null
  return { coordinatorIds: grantedCoordinatorIds(event), memberOrganiserIds: [] }
}
