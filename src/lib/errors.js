// Turn an error into a friendly, translated message
export function errorText(t, e) {
  const raw = e?.code || e?.message || ''
  if (raw.startsWith('err.')) return t(raw)
  const m = raw.match(/auth\/[a-z-]+/)
  if (m) {
    const key = {
      'auth/user-not-found': 'err.auth.credentials',
      'auth/wrong-password': 'err.auth.credentials',
      'auth/invalid-credential': 'err.auth.credentials',
      'auth/invalid-login-credentials': 'err.auth.credentials',
      'auth/email-already-in-use': 'err.auth.emailInUse',
      'auth/weak-password': 'err.auth.weakPassword',
      'auth/invalid-email': 'err.auth.invalidEmail',
      'auth/too-many-requests': 'err.auth.tooMany',
      'auth/google-demo': 'err.auth.googleDemo',
      'auth/popup-closed-by-user': 'err.auth.popupClosed',
      'auth/network-request-failed': 'err.network',
    }[m[0]]
    if (key) return t(key)
  }
  console.error(e)
  return t('err.generic')
}
