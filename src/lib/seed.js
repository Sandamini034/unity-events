// Starting data for demo mode. The app starts empty: no institutions, events,
// chats or other sample content. The only thing created here is the one
// account that can sign in (DEMO_LOGIN below). Everything else is made in the app.

// The only login in demo mode: a platform admin. To create events, register an
// institution (or join one with an invite code) from the dashboard; the admin
// then runs it like a coordinator too.
export const DEMO_LOGIN = { email: 'lahiru.senadheera2002@gmail.com', password: 'dem123' }

// Every collection the app uses, so each one exists (empty) from the start
export const COLLECTIONS = [
  'users',
  'institutions',
  'subscriptions',
  'events',
  'registrations',
  'teams',
  'messages',
  'announcements',
  'invitations',
  'feedback',
  'notifications',
  'reports',
  'notices',
  'adminLogs',
  'volunteers',
  'photos',
  'planRequests',
  'tasks',
]

export function buildSeed() {
  const s = { _accounts: {} }
  for (const name of COLLECTIONS) s[name] = {}

  s.users.u_lahiru = {
    name: 'Lahiru Senadheera',
    email: DEMO_LOGIN.email,
    role: 'admin',
    institutionId: null,
    preferredLanguage: 'en',
    grade: '',
    approved: true,
    under18: false,
    suspended: false,
    mutedUserIds: [],
    createdAt: Date.now(),
  }
  s._accounts.u_lahiru = { email: DEMO_LOGIN.email, plain: DEMO_LOGIN.password }

  return s
}
