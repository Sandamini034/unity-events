import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import AppLayout from './components/layout/AppLayout'
import PublicLayout from './components/layout/PublicLayout'
import { PageLoader } from './components/ui'
import { isAdmin } from './lib/api'
import { isOrgAdmin, canCreateEvents } from './lib/roles'

const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/auth/Login'))
const Signup = lazy(() => import('./pages/auth/Signup'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const Onboarding = lazy(() => import('./pages/auth/Onboarding'))
const Suspended = lazy(() => import('./pages/auth/Suspended'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const EventsList = lazy(() => import('./pages/events/EventsList'))
const EventDetail = lazy(() => import('./pages/events/EventDetail'))
const EventForm = lazy(() => import('./pages/events/EventForm'))
const Tickets = lazy(() => import('./pages/Tickets'))
const Chats = lazy(() => import('./pages/Chats'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const Institutions = lazy(() => import('./pages/Institutions'))
const InstitutionProfile = lazy(() => import('./pages/InstitutionProfile'))
const Manage = lazy(() => import('./pages/manage/Manage'))
const Admin = lazy(() => import('./pages/admin/Admin'))
const Reports = lazy(() => import('./pages/Reports'))
const Certificate = lazy(() => import('./pages/Certificate'))
const Profile = lazy(() => import('./pages/Profile'))
const Notifications = lazy(() => import('./pages/Notifications'))
const NotFound = lazy(() => import('./pages/NotFound'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    // newer browsers return a Promise from scrollTo, so keep this a block
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function RequireAuth({ children, when }) {
  const { authUser, user, loading, needsProfile } = useAuth()
  const location = useLocation()
  if (loading) return <PageLoader />
  if (!authUser) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (needsProfile) return <Navigate to="/onboarding" replace />
  if (user?.suspended) return <Suspended />
  if (when && !when(user)) return <Navigate to="/dashboard" replace />
  return children
}

// Logged-in users see the app shell; guests see the public site
function Shell() {
  const { user, loading } = useAuth()
  if (loading) return <PageLoader />
  return user && !user.suspended ? <AppLayout /> : <PublicLayout />
}

function GuestOnly({ children }) {
  const { user, loading, needsProfile } = useAuth()
  if (loading) return <PageLoader />
  if (needsProfile) return <Navigate to="/onboarding" replace />
  if (user) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<GuestOnly><Landing /></GuestOnly>} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot" element={<ForgotPassword />} />
          <Route path="/onboarding" element={<Onboarding />} />
        </Route>

        {/* Pages that guests can also view (public event pages, directory, calendar) */}
        <Route element={<Shell />}>
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/institutions" element={<Institutions />} />
          <Route path="/institutions/:id" element={<InstitutionProfile />} />
          <Route path="/calendar" element={<CalendarPage />} />
        </Route>

        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/events" element={<EventsList />} />
          <Route path="/events/new" element={<RequireAuth when={canCreateEvents}><EventForm /></RequireAuth>} />
          {/* Event coordinators edit (EventForm checks the event role) */}
          <Route path="/events/:id/edit" element={<EventForm />} />
          <Route path="/tickets" element={<Tickets />} />
          <Route path="/chats" element={<Chats />} />
          <Route path="/manage" element={<RequireAuth when={isOrgAdmin}><Manage /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth when={isAdmin}><Admin /></RequireAuth>} />
          <Route path="/reports" element={<RequireAuth when={(u) => isOrgAdmin(u) || isAdmin(u)}><Reports /></RequireAuth>} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>

        <Route path="/certificate/:regId" element={<RequireAuth><Certificate /></RequireAuth>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
