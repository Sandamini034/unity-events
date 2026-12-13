import {
  Trophy,
  Music2,
  GraduationCap,
  Wrench,
  HeartHandshake,
  PartyPopper,
  School,
  Building2,
  Users,
  Home,
} from 'lucide-react'

export const EVENT_TYPES = {
  sports: { icon: Trophy, color: 'from-orange-400 to-rose-500', badge: 'orange', emoji: '🏃' },
  cultural: { icon: Music2, color: 'from-fuchsia-500 to-pink-500', badge: 'pink', emoji: '🎭' },
  academic: { icon: GraduationCap, color: 'from-sky-500 to-indigo-500', badge: 'blue', emoji: '🧠' },
  workshop: { icon: Wrench, color: 'from-violet-500 to-purple-600', badge: 'brand', emoji: '🛠️' },
  community: { icon: HeartHandshake, color: 'from-emerald-400 to-teal-600', badge: 'green', emoji: '🤝' },
  celebration: { icon: PartyPopper, color: 'from-amber-400 to-orange-500', badge: 'amber', emoji: '🎉' },
}

export const INSTITUTION_TYPES = {
  school: { icon: School },
  university: { icon: Building2 },
  club: { icon: Users },
  community: { icon: Home },
}

export const BANNERS = {
  sunset: 'from-orange-400 via-pink-500 to-fuchsia-600',
  sunrise: 'from-yellow-300 via-orange-400 to-rose-500',
  ocean: 'from-cyan-400 via-sky-500 to-indigo-600',
  forest: 'from-lime-400 via-emerald-500 to-teal-600',
  grape: 'from-violet-500 via-purple-500 to-fuchsia-500',
  festival: 'from-amber-400 via-rose-500 to-violet-600',
  mint: 'from-teal-300 via-cyan-400 to-blue-500',
  night: 'from-indigo-700 via-violet-700 to-fuchsia-600',
}

export const DISTRICTS = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota',
  'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale',
  'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura',
  'Trincomalee', 'Vavuniya',
]

export const LOGO_EMOJIS = ['🏫', '🎓', '🗼', '🌴', '⚙️', '🌅', '🎨', '📚', '🌿', '⭐', '🦚', '🐘', '🪷', '🏏', '🎵', '🔬']
export const LOGO_COLORS = [
  'from-violet-500 to-fuchsia-500',
  'from-sky-500 to-indigo-500',
  'from-emerald-400 to-teal-600',
  'from-orange-400 to-pink-500',
  'from-rose-400 to-red-500',
  'from-amber-400 to-orange-500',
  'from-cyan-400 to-blue-600',
  'from-slate-500 to-slate-700',
]

// Institution roles (see lib/roles.js)
export const ROLE_BADGE = {
  admin: 'red',
  orgAdmin: 'brand',
  member: 'teal',
}

// Event roles
export const EVENT_ROLE_BADGE = {
  orgAdmin: 'brand',
  coordinator: 'amber',
  participant: 'teal',
}

export const REG_STATUS_BADGE = {
  approved: 'green',
  pending: 'amber',
  waitlist: 'blue',
  rejected: 'red',
  cancelled: 'slate',
}

export const CHALLENGE_TEMPLATES = [
  { key: 'quiz', type: 'quiz', maxPoints: 30 },
  { key: 'relay', type: 'sports', maxPoints: 50 },
  { key: 'cultural', type: 'cultural', maxPoints: 20 },
  { key: 'project', type: 'project', maxPoints: 40 },
  { key: 'hunt', type: 'project', maxPoints: 30 },
]
