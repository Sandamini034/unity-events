// Runs before `npm run deploy`. The Firebase keys are baked into the site when it is
// built, so building without them would put the DEMO version online by mistake.
import { loadEnv } from 'vite'

const env = loadEnv('production', process.cwd(), 'VITE_')
// On GitHub Actions the keys come from the ENV_LOCAL secret (.github/workflows/firebase-deploy.yml).
const where = process.env.GITHUB_ACTIONS
  ? 'Check the ENV_LOCAL secret on GitHub: it must hold your whole .env.local file (see FIREBASE_SETUP.md, Step 11).'
  : 'Create .env.local with your Firebase keys first (see FIREBASE_SETUP.md, Step 3).'
const missing = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'].filter((k) => !env[k])

if (missing.length) {
  console.error(`\n✖ Not deploying: ${missing.join(', ')} missing.`)
  console.error(`  ${where}\n`)
  process.exit(1)
}
if (env.VITE_FIREBASE_EMULATORS === 'true') {
  console.error('\n✖ Not deploying: VITE_FIREBASE_EMULATORS=true in your .env file.')
  console.error(`  Remove that line so the live site uses the real Firebase project.${process.env.GITHUB_ACTIONS ? ' (On GitHub: in the ENV_LOCAL secret.)' : ''}\n`)
  process.exit(1)
}
console.log(`✔ Building for Firebase project "${env.VITE_FIREBASE_PROJECT_ID}"`)
