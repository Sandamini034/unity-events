# UnityEvents

An inclusive, trilingual (Sinhala, Tamil and English) event management system that brings
schools, universities, clubs and community groups in Sri Lanka together. Institutions plan
events jointly, students register and check in with a QR code, announcements and chat are
translated into each reader's language, and mixed teams are formed across institutions and
languages.

Built with **React + Vite**, **Tailwind CSS**, **Firebase** (Auth, Firestore, Hosting) and
**Google Cloud Translation**, following the UnityEvents project document.

---

## Quick start

You need Node.js 20 or newer.

```bash
npm install
npm run dev        # opens http://localhost:5173
```

With no `.env` file the app starts in **demo mode**: everything is stored in your browser
(localStorage) and sample institutions, events, teams, chats and results are loaded, so you
can try every feature without setting up Firebase.

Other scripts:

```bash
npm run build      # production build in dist/
npm run preview    # serve the production build on http://localhost:4173
npm test           # unit tests (team generator, word filter, plans, translations)
```

### Demo login

Demo mode has one account:

- **Email:** lahiru.senadheera2002@gmail.com
- **Password:** `dem123`

It is a platform admin who also coordinates Lighthouse Maha Vidyalaya (Galle), so this one
account reaches every feature: the admin panel, managing the institution, creating events,
reports, and also signing up for events, a QR ticket and a certificate. The other people in the
sample data (students, teachers, other institutions) fill the events, teams and chats but cannot
sign in. New accounts can still be created with **Sign up**.

**Try the translated chat:** open an event chat (for example the inter-school sports meet) and
switch the language at the top. Messages that others wrote in Sinhala, Tamil or English appear
in the language you chose, with a button to see the original.

To start again with fresh sample data, use **Profile → Reset demo data**.

---

## Features

| | Feature | Where |
| --- | --- | --- |
| F1 | Institution registration, approval by the admin, public directory and profiles, coordinators approve members | Institutions, Manage |
| F2 | Accounts and roles (participant, organiser, coordinator, admin), email or Google sign-in, under-18 accounts approved by a teacher. Ethnicity and religion are never asked for or stored | Sign up, Onboarding, Manage |
| F3 | Create and publish events: type, date, venue, capacity, audience (public, invited institutions, own institution), registration mode | Events → New event |
| F4 | Joint organising: invite other institutions as co-organisers, shared planning checklist | Event → Planning |
| F5 | Registration with approval, waiting list that moves up automatically, QR ticket | Event → Register, My tickets |
| F6 | Announcements and in-app notifications, optional browser notifications | Event → Announcements, bell icon |
| F7 | Cultural calendar of Sri Lankan festivals, cultural guides, volunteer sign-up | Calendar |
| F8 | Chat with automatic translation into each reader's language | Event → Chat, Chats |
| F9 | Full Sinhala, Tamil and English interface, switchable at any time | Language switcher |
| F10 | Mixed-team generator that balances institutions and languages | Event → Teams |
| F11 | Challenges from templates (quiz, relay, cultural, project, treasure hunt) with scoring | Event → Challenges |
| F12 | QR check-in with the camera, or by name, with live attendance | Event → Check-in |
| F13 | Results and leaderboard, photo gallery, downloadable certificates (PDF) | Event → Results, My tickets |
| F14 | Anonymous feedback survey after the event | Event → Feedback |
| F15 | Cohesion dashboard (cross-institution contact, mixed teams, feedback), CSV and PDF export on Pro | Reports |
| F16 | Admin panel: approve institutions, suspend users, moderate reported messages, platform notices, word filter | Admin |
| F17 | Free, Starter, Pro and Network plans with usage meters and plan requests | Manage → Plan |
| F18 | Accessibility and low data: keyboard and screen-reader friendly, reduced motion, offline cache, compressed photos | Everywhere |

---

## Using Firebase (real accounts and shared data)

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. **Authentication → Sign-in method:** enable **Email/Password** and **Google**.
3. **Firestore Database:** create a database (production mode).
4. **Project settings → Your apps:** add a Web app and copy its config values.
5. Copy `.env.example` to `.env` and fill in the `VITE_FIREBASE_*` values.
6. Restart `npm run dev`. The demo badge disappears and the app uses Firebase.

**The first admin:** sign up normally, then in the Firestore console open
`users/<your uid>` and change `role` to `admin`. From then on you can approve institutions
and manage the platform from the Admin page. If that account also belongs to an institution
(join or create one before changing the role), it can run that institution like a coordinator
too, just like the demo login.

Photos are resized in the browser and stored inside Firestore documents, so Firebase Storage
is not needed.

### Translation

Set `VITE_GOOGLE_TRANSLATE_API_KEY` to a Google Cloud Translation API key. Because the key is
used in the browser, **restrict it** in Google Cloud Console (APIs & Services → Credentials):

- *Application restrictions:* HTTP referrers, with your site's address (and `localhost` for
  development).
- *API restrictions:* Cloud Translation API only.

Without a key, the app falls back to the free MyMemory service, which is fine for testing.
Set `VITE_TRANSLATION_PROVIDER=none` to turn machine translation off. Translations are cached
on each message, so the same message is never translated twice.

### Deploy

```bash
npm install -g firebase-tools
firebase login
firebase use --add            # choose your project
npm run build
firebase deploy               # deploys the Firestore rules and the site
```

`firebase.json` serves `dist/` with a rewrite to `index.html`, so deep links work.

---

## Testing

- `npm test` runs the unit tests in `tests/` with Node's built-in test runner. They cover
  the mixed-team generator, the word filter, plan limits and that every English text has a
  Sinhala and Tamil translation with the same placeholders.
- `firestore.rules` is a solid starting point that matches how the app writes data. Before a
  real pilot, test and tighten it with the
  [Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite)
  (`firebase emulators:start`). Note that guests (not signed in) can see public events and
  the institution directory; everything else needs an account.

---

## Project structure

```
src/
  App.jsx                 routes (pages are loaded lazily)
  main.jsx                entry point
  index.css               Tailwind theme, colours and animations
  context/AuthContext.jsx signed-in user and profile
  i18n/                   en.js, si.js, ta.js and the translation hook
  lib/
    db/                   localDb.js (demo mode) and firebaseDb.js, same interface
    api.js                app actions: events, registrations, invitations, notifications
    teams.js              mixed-team generator
    translate.js          Google Translation / MyMemory with caching
    moderation.js         trilingual word filter
    plans.js              plan limits and usage meters
    seed.js               sample data for demo mode
    festivals.js          cultural calendar data
  components/             layout (header, sidebar, language switcher) and UI kit
  pages/                  landing, auth, dashboard, events and their tabs, calendar,
                          chats, tickets, certificate, reports, manage, admin, profile
tests/                    unit tests
firestore.rules           Firestore security rules
firebase.json             Firebase Hosting and rules config
```

---

## Privacy

- Ethnicity and religion are never collected or stored, and the security rules reject them.
- Feedback answers are saved without a user id, so they stay anonymous.
- Reports show only group totals.
- Users can download all their data as JSON or delete their account from their profile.
