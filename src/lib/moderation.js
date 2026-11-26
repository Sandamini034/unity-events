// Simple bad-word filter for English, Sinhala and Tamil chat (F8).
// The list is intentionally short. The team should extend it with words
// reviewed by native speakers. Matching is case-insensitive.
const WORDS = {
  en: ['fuck', 'fucking', 'shit', 'bitch', 'bastard', 'asshole', 'slut'],
  si: ['පකයා', 'හුත්තා', 'හුකන', 'වේසි', 'බැල්ලි'],
  ta: ['புண்டை', 'ஓத்த', 'தேவடியா', 'சூத்து', 'பொட்டை'],
  // common words typed in English letters
  latin: ['pakaya', 'huththa', 'hukanna', 'wesi', 'punda', 'otha'],
}

const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Latin words must match whole words (so "Scunthorpe"-style false alarms are rare);
// Sinhala and Tamil words match anywhere because suffixes attach to the word.
const PATTERNS = [
  ...[...WORDS.en, ...WORDS.latin].map((w) => new RegExp(`\\b${esc(w)}\\b`, 'gi')),
  ...[...WORDS.si, ...WORDS.ta].map((w) => new RegExp(esc(w), 'g')),
]

export function containsBadWords(text = '') {
  return PATTERNS.some((re) => {
    re.lastIndex = 0
    return re.test(text)
  })
}

export function cleanText(text = '') {
  let out = text
  for (const re of PATTERNS) out = out.replace(re, (m) => '•'.repeat([...m].length))
  return out
}
