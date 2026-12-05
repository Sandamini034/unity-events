// Subscription plans and usage limits (F17, section 12.3).
// Prices and limits are examples; they will be set after the pilot.

export const PLANS = {
  free: {
    id: 'free',
    price: 0,
    members: 100,
    activeEvents: 2,
    translations: 200,
    reports: false,
    color: 'from-teal-400 to-emerald-500',
  },
  starter: {
    id: 'starter',
    price: 2000,
    members: 500,
    activeEvents: 10,
    translations: 1000,
    reports: false,
    color: 'from-sky-500 to-indigo-500',
  },
  pro: {
    id: 'pro',
    price: 5000,
    members: 2000,
    activeEvents: Infinity,
    translations: 3000,
    reports: true,
    color: 'from-violet-500 to-fuchsia-500',
    popular: true,
  },
  network: {
    id: 'network',
    price: null,
    members: Infinity,
    activeEvents: Infinity,
    translations: Infinity,
    reports: true,
    color: 'from-orange-400 to-pink-500',
  },
}

export const PLAN_ORDER = ['free', 'starter', 'pro', 'network']

export function planOf(sub) {
  return PLANS[sub?.plan] || PLANS.free
}

export function usageLevel(used, limit) {
  if (limit === Infinity) return { pct: 0, level: 'ok' }
  const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100))
  return { pct, level: pct >= 100 ? 'full' : pct >= 80 ? 'warn' : 'ok' }
}

export const fmtLimit = (n) => (n === Infinity ? '∞' : n.toLocaleString())
