import confetti from 'canvas-confetti'

// A short burst of confetti in the brand colours
export function celebrate() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const colors = ['#7c3aed', '#ec4899', '#f59e0b', '#14b8a6']
  confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 }, colors })
  setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0 }, colors }), 200)
  setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1 }, colors }), 300)
}
