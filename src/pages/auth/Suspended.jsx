import { ShieldAlert, LogOut } from 'lucide-react'
import { Button, EmptyState } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'

export default function Suspended() {
  const { t } = useI18n()
  const { signOut } = useAuth()
  return (
    <div className="flex min-h-screen items-center justify-center bg-mesh p-6">
      <div className="card max-w-md">
        <EmptyState
          icon={ShieldAlert}
          title={t('auth.suspendedTitle')}
          description={t('auth.suspendedText')}
          action={<Button variant="secondary" icon={LogOut} onClick={signOut}>{t('nav.signOut')}</Button>}
        />
      </div>
    </div>
  )
}
