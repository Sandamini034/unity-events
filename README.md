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
(localStorage), so you can try every feature without setting up Firebase. The app starts
empty: there are no sample institutions, events, chats or other data, only the demo login.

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

It is a platform admin. To create events, register your institution (or join one with an
invite code) from the dashboard: because you are an admin it is approved straight away, and you
keep the admin role while running the institution like an institution admin. From there this one
account reaches every feature: the admin panel, managing the institution, creating events,
reports, and also signing up for events, a QR ticket and a certificate. New accounts can be
created with **Sign up**, for example to try the translated chat with a second person in
another tab.

To clear everything and start again from an empty app, use **Profile → Reset demo data**.

---

## Features

| | Feature | Where |
| --- | --- | --- |
| F1 | Institution registration, approval by the admin, public directory and profiles, institution admins approve members and can make other members admins | Institutions, Manage |
| F2 | Accounts and roles (see [Roles](#roles) below), email or Google sign-in, under-18 accounts approved by a teacher. Ethnicity and religion are never asked for or stored | Sign up, Onboarding, Manage |
| F3 | Create and publish events: type, date, venue, capacity, audience (public, invited institutions, own institution), registration mode | Events → New event |
| F4 | Joint organising: invite other institutions as co-organisers. Event roles: each event has coordinators and participants, set per event in the Participants tab. Event tasks: coordinators give each task to an organising institution, a team, a coordinator or a registered (approved) participant, with an optional due date. Participants see only their own and their team's tasks, move them through To do / In progress / Done and post updates | Event → Participants, Event → Tasks |
| F5 | Registration with approval, waiting list that moves up automatically, QR ticket | Event → Register, My tickets |
| F6 | Announcements and in-app notifications, optional browser notifications | Event → Announcements, bell icon |
| F7 | Cultural calendar of Sri Lankan festivals, cultural guides, volunteer sign-up | Calendar |
| F8 | Chat with automatic translation into each reader's language | Event → Chat, Chats |
| F9 | Full Sinhala, Tamil and English interface, switchable at any time | Language switcher |
| F10 | Mixed-team generator that balances institutions and languages, plus custom teams: pick any members and give the team a name, emoji and colour | Event → Teams |
| F11 | Challenges from templates (quiz, relay, cultural, project, treasure hunt) with scoring | Event → Challenges |
| F12 | QR check-in with the camera, or by name, with live attendance | Event → Check-in |
| F13 | Results and leaderboard, photo gallery, downloadable certificates (PDF) | Event → Results, My tickets |
| F14 | Anonymous feedback survey after the event | Event → Feedback |
| F15 | Cohesion dashboard (cross-institution contact, mixed teams, feedback), CSV and PDF export on Pro | Reports |
| F16 | Admin panel: approve institutions, suspend users, moderate reported messages, platform notices, word filter | Admin |
| F17 | Free, Starter, Pro and Network plans with usage meters and plan requests | Manage → Plan |
| F18 | Accessibility and low data: keyboard and screen-reader friendly, reduced motion, offline cache, compressed photos | Everywhere |

### Roles

There are two kinds of role, and they are separate.

**In an institution** (set in Manage → Members):

- **Institution admin**: creates events, approves members, makes other members admins, manages
  the plan and invitations. Whoever registers the institution is its first admin and can't be
  demoted by other admins.
- **Member**: joins events and does the tasks given to them. Members can't create events.

**In each event** (set in the event's Participants tab), so the same person can coordinate one
event and take part in another:

- **Coordinator**: edits the event, approves registrations, builds teams, posts announcements,
  and creates and assigns tasks. The admins of every organising institution are coordinators
  of its events automatically. A coordinator can make any member of an organising institution
  a coordinator of that event, or turn them back into a participant.
- **Participant**: sees and does only the tasks given to them or their team.

Only coordinators from the lead institution can invite or remove partner institutions; a
partner's coordinators approve registrations from their own institution. The platform
**admin** can do everything. Older accounts with the roles coordinator, organiser or
participant are moved to institution admin or member the next time they sign in, and older
events move their "organiser access" members to coordinators when a coordinator opens them.

The security rules in `firestore.rules` check all of this, not just the screens.

---

## Using Firebase (real accounts and shared data)

**Full step-by-step guide: [FIREBASE_SETUP.md](FIREBASE_SETUP.md)** (about 20 minutes, free Spark plan).

In short:

1. Create a project in the [Firebase console](https://console.firebase.google.com) and add a **Web app**.
2. **Authentication → Sign-in method:** enable **Email/Password** and **Google**.
3. **Firestore:** create a database (Standard edition, production mode), then paste
   `firestore.rules` into its **Rules** tab and **Publish**.
4. Copy `.env.example` to `.env.local` and fill in the `VITE_FIREBASE_*` values.
5. Restart `npm run dev`. The "Demo mode" badge disappears and the app uses Firebase.

**The first admin:** sign up normally (register your institution at the same time), then in
the Firestore console open `users/<your uid>` and change `role` to `admin`. From then on you
can approve institutions and manage the platform from the Admin page, and run your own
institution as its admin too, just like the demo login.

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
npm install -g firebase-tools   # once per computer
firebase login                  # once per computer
firebase use --add              # once: choose your project, alias "default"
npm run deploy                  # checks .env.local, builds, deploys the site and the Firestore rules
```

`firebase.json` serves `dist/` with a rewrite to `index.html`, so deep links work.
See Step 10 of [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for the details and Windows tips.

**Automatic deploys:** every merge into `main` is deployed by GitHub Actions
(`.github/workflows/firebase-deploy.yml`: tests, then the same `npm run deploy`).
It needs two repository secrets, `ENV_LOCAL` and `FIREBASE_SERVICE_ACCOUNT`; the one-time setup is
Step 11 of [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

---

## Testing

- `npm test` runs the unit tests in `tests/` with Node's built-in test runner. They cover
  the mixed-team generator, the word filter, plan limits and that every English text has a
  Sinhala and Tamil translation with the same placeholders.
- `firestore.rules` matches how the app writes data. It was checked end to end against the
  [Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite): sign-up, invite
  codes, under-18 approval, joint events, registration and waiting list, chat and reports,
  check-in, teams, results, feedback, plans and the admin panel, with every page opened by
  every role and no permission errors. To run the app against the emulators yourself
  (needs Java), set `VITE_FIREBASE_EMULATORS=true` with a project id such as
  `demo-unityevents` in `.env.local`, then run `npm run emulators` and `npm run dev`.
  Guests (not signed in) can see public events, their announcements and the institution
  directory; everything else needs an account.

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
    roles.js              institution and event roles (who can do what)
    teams.js              mixed-team generator and custom teams
    tasks.js              event tasks: assignees, due dates, sorting
    translate.js          Google Translation / MyMemory with caching
    moderation.js         trilingual word filter
    plans.js              plan limits and usage meters
    seed.js               starting data for demo mode (just the demo login)
    festivals.js          cultural calendar data
  components/             layout (header, sidebar, language switcher) and UI kit
  pages/                  landing, auth, dashboard, events and their tabs, calendar,
                          chats, tickets, certificate, reports, manage, admin, profile
tests/                    unit tests
firestore.rules           Firestore security rules
firebase.json             Firebase Hosting and rules config
.github/workflows/        firebase-deploy.yml: deploys to Firebase on every merge into main
```

---

## Privacy

- Ethnicity and religion are never collected or stored, and the security rules reject them.
- Feedback answers are saved without a user id, so they stay anonymous.
- Reports show only group totals.
- Users can download all their data as JSON or delete their account from their profile.
