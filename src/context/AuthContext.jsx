import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { auth, db } from '../lib/db'
import { useI18n } from '../i18n'
import { hasLegacyRole } from '../lib/roles'
import { migrateMyRole } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { lang, setLang } = useI18n()
  const [authUser, setAuthUser] = useState(undefined) // undefined = still loading
  const [profile, setProfile] = useState(undefined)
  const [institution, setInstitution] = useState(null)
  const syncedLang = useRef(null)

  useEffect(() => auth.onChange((u) => setAuthUser(u || null)), [])

  useEffect(() => {
    if (!authUser) {
      setProfile(authUser === null ? null : undefined)
      syncedLang.current = null
      return
    }
    setProfile(undefined)
    return db.subscribeDoc('users', authUser.uid, (p) => setProfile(p ? { ...p, id: authUser.uid } : null))
  }, [authUser])

  // When someone signs in, switch the interface to their preferred language once
  useEffect(() => {
    if (profile?.preferredLanguage && syncedLang.current !== profile.id) {
      syncedLang.current = profile.id
      if (profile.preferredLanguage !== lang) setLang(profile.preferredLanguage)
    }
  }, [profile, lang, setLang])

  // Older accounts move to the new role names (institution admin / member) once
  useEffect(() => {
    if (profile && hasLegacyRole(profile) && !profile.suspended) {
      migrateMyRole(profile).catch((e) => console.warn('Could not update the role name', e))
    }
  }, [profile])

  useEffect(() => {
    if (!profile?.institutionId) {
      setInstitution(null)
      return
    }
    return db.subscribeDoc('institutions', profile.institutionId, setInstitution)
  }, [profile?.institutionId])

  const loading = authUser === undefined || (authUser && profile === undefined)

  const value = {
    authUser,
    user: profile || null,
    institution,
    loading,
    needsProfile: !!authUser && profile === null,
    signIn: auth.signIn,
    signUp: auth.signUp,
    signInWithGoogle: auth.signInWithGoogle,
    signInAs: auth.signInAs,
    signOut: auth.signOut,
    resetPassword: auth.resetPassword,
    deleteAccount: auth.deleteAccount,
    assertRecentLogin: auth.assertRecentLogin,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
