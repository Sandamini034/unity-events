import { useState } from 'react'
import { MessagesSquare, ShieldCheck, Users } from 'lucide-react'
import { useI18n } from '../../../i18n'
import ChatRoom from '../../../components/chat/ChatRoom'
import { teamMeta } from '../../../lib/teams'
import { cn } from '../../../lib/utils'

export default function ChatTab({ event, coordinator, myTeam, myTeams = [], teams, instMap, myReg }) {
  const { t, tr } = useI18n()
  const options = [
    (coordinator || myReg?.status === 'approved') && { id: `event_${event.id}`, icon: MessagesSquare, label: t('chat.event'), sub: t('chat.eventSub') },
    coordinator && event.coOrganiserIds?.length > 0 && { id: `org_${event.id}`, icon: ShieldCheck, label: t('chat.organiser'), sub: t('chat.organiserSub') },
    ...(event.teamsPublished ? myTeams.map((tm) => ({ id: `team_${tm.id}`, icon: Users, label: t('chat.team', { name: tr(teamMeta(tm)) }), sub: t('chat.teamSub') })) : []),
    ...(coordinator ? teams.filter((tm) => !myTeams.some((x) => x.id === tm.id) || !event.teamsPublished).map((tm) => ({ id: `team_${tm.id}`, icon: Users, label: t('chat.team', { name: tr(teamMeta(tm)) }), sub: t('chat.teamSubOrg') })) : []),
  ].filter(Boolean)
  const [active, setActive] = useState(options.find((o) => o.id.startsWith('team_') && myTeam && o.id === `team_${myTeam.id}`)?.id || options[0]?.id)
  const current = options.find((o) => o.id === active) || options[0]
  if (!current) return null
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
      <div className="scrollbar-thin flex gap-2 overflow-x-auto lg:flex-col">
        {options.map((o) => (
          <button
            key={o.id}
            onClick={() => setActive(o.id)}
            className={cn('flex min-w-52 items-center gap-3 rounded-2xl p-3 text-left transition lg:min-w-0', current.id === o.id ? 'bg-white shadow-md ring-2 ring-brand-400' : 'bg-white/60 ring-1 ring-slate-200 hover:bg-white')}
          >
            <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', current.id === o.id ? 'bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white' : 'bg-slate-100 text-slate-500')}>
              <o.icon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-slate-800">{o.label}</span>
              <span className="block truncate text-xs text-slate-500">{o.sub}</span>
            </span>
          </button>
        ))}
      </div>
      <ChatRoom key={current.id} chatId={current.id} event={event} title={current.label} subtitle={event.title} instMap={instMap} canPost={event.status !== 'cancelled'} />
    </div>
  )
}
