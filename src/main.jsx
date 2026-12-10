import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import './index.css'
import App from './App'
import { I18nProvider } from './i18n'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './components/ui/Toast'

// After a new version is deployed, a tab that was opened earlier still asks for the old page
// files (their names change with every build), and those are gone from the server. Reload once
// to get the new version instead of showing a blank page.
window.addEventListener('vite:preloadError', (event) => {
  const key = 'unityevents:reloaded-for-update'
  try {
    const last = Number(sessionStorage.getItem(key)) || 0
    if (Date.now() - last < 30_000) return // reloaded just now and it still fails: show the error
    sessionStorage.setItem(key, String(Date.now()))
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      {/* Respect the "reduce motion" accessibility setting */}
      <MotionConfig reducedMotion="user">
        <I18nProvider>
          <AuthProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </AuthProvider>
        </I18nProvider>
      </MotionConfig>
    </BrowserRouter>
  </StrictMode>,
)
