# Connect UnityEvents to Firebase (step by step)

This guide turns on **real accounts and a shared online database** for UnityEvents.
It takes about 20 minutes and is free (Firebase **Spark** plan, no credit card).

Until you finish it, the app keeps running in **demo mode** (data saved only in your browser).
You can switch back to demo mode at any time (see the end of this guide).

**What the app already does with Firebase**

- Sign up and sign in with **email and password**, or **Continue with Google**
- Forgot password emails
- All data (institutions, events, registrations, chat, teams, results...) saved in **Cloud Firestore**,
  shared by everyone who uses the app
- Security rules (`firestore.rules`) so people can only change what they are allowed to

---

## Step 1: Create the Firebase project

1. Open <https://console.firebase.google.com> and sign in with your Google account.
2. Click **Create a project** (or **Add project**).
3. Project name: `unity-events` (any name is fine). Click **Continue**.
4. Gemini and Google Analytics are optional. You can turn both **off** for this project.
5. Click **Create project**, wait, then click **Continue**.

You are now on the project's home page.

## Step 2: Add a Web app and copy its settings

1. On the project home page, click the **Web** icon `</>` (if you see **Add app**, click it first, then **Web**).
2. App nickname: `UnityEvents web`. Leave **Firebase Hosting** unticked for now.
3. Click **Register app**.
4. Firebase shows some code with `const firebaseConfig = { ... }`. Keep this page open,
   you need these 6 values in the next step:

   ```js
   apiKey: "AIza....",
   authDomain: "unity-events-xxxx.firebaseapp.com",
   projectId: "unity-events-xxxx",
   storageBucket: "unity-events-xxxx.firebasestorage.app",
   messagingSenderId: "1234567890",
   appId: "1:1234567890:web:abc123..."
   ```

5. Click **Continue to console**.

Lost the page? Click the gear icon ⚙ next to **Project Overview** → **Project settings** →
scroll down to **Your apps** → the config is shown there.

## Step 3: Put the settings in `.env.local`

1. Open the project folder (`E:\Education\PROJECTS\unity-events`) in VS Code.
2. Make a copy of the file `.env.example` in the **same folder** and name the copy **`.env.local`**
   (the name starts with a dot).
3. Fill in the 6 values from Step 2, **without quotes**:

   ```env
   VITE_FIREBASE_API_KEY=AIza....
   VITE_FIREBASE_AUTH_DOMAIN=unity-events-xxxx.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=unity-events-xxxx
   VITE_FIREBASE_STORAGE_BUCKET=unity-events-xxxx.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
   VITE_FIREBASE_APP_ID=1:1234567890:web:abc123...
   ```

4. Save the file.

> `.env.local` is already in `.gitignore`, so **GitHub Desktop will not show it and it will not be
> uploaded**. That is correct. Each teammate makes their own `.env.local` with the same values
> (send them the values privately, for example on WhatsApp).
>
> These web keys are not passwords: every Firebase website sends them to the browser. Your data is
> protected by the security rules in Step 6, so do Step 6 before you share the app.

## Step 4: Turn on the sign-in methods

1. In the Firebase console left menu, open **Security → Authentication**
   (in some console versions it is under **Build → Authentication**). Click **Get started**.
2. Open the **Sign-in method** tab.
3. Click **Email/Password** → switch on the first **Enable** → **Save**.
   (Leave "Email link (passwordless sign-in)" off.)
4. Click **Google** (if you don't see it, click **Add new provider** first) → **Enable** →
   choose your email as the **Project support email** → **Save**.

## Step 5: Create the Firestore database

1. Left menu: **Databases & Storage → Firestore** (or **Build → Firestore Database**).
2. Click **Create database**.
3. If it asks for an edition, choose **Standard edition**. Keep the database ID as **(default)**.
4. Location: **asia-south1 (Mumbai)**, the closest to Sri Lanka.
   You cannot change this later, but any location works.
5. Choose **Start in production mode** → **Create**.

## Step 6: Publish the security rules (important)

The database starts locked ("production mode"), so the app cannot read or write anything until
you publish the UnityEvents rules.

**Easy way (copy and paste):**

1. In VS Code, open `firestore.rules` from the project folder, select all (`Ctrl+A`) and copy (`Ctrl+C`).
2. In the Firebase console, in **Firestore**, open the **Rules** tab.
3. Delete everything in the editor, paste (`Ctrl+V`) and click **Publish**.

**Or with the Firebase command line** (also used for deploying in Step 10):

```bash
npm install -g firebase-tools
firebase login
firebase use --add                     # choose your project, alias: default
firebase deploy --only firestore:rules
```

Whenever `firestore.rules` changes in the repo, publish it again the same way.

## Step 7: Start the app and create your account

1. In the terminal, stop the dev server if it is running (`Ctrl+C`) and start it again:

   ```bash
   npm run dev
   ```

   Vite only reads `.env.local` when it starts, so a restart is needed.
2. Open <http://localhost:5173>. The **"Demo mode"** label (in the page footer, and at the top
   after you sign in) must be **gone**. In the browser console (press `F12`) you will also see
   `[UnityEvents] Firebase project "unity-events-xxxx"`.
3. Click **Get started**, choose **Register an institution**, and fill in your details and your
   school. Click **Create account**.
4. Check it worked in the Firebase console:
   - **Authentication → Users** shows your email.
   - **Firestore → Data** shows the collections `users`, `institutions` and `subscriptions`.

> The demo login (`dem123`) and the sample events only exist in demo mode.
> Firebase starts **empty**: you create the real institutions, events and people.

## Step 8: Make yourself the platform admin

New accounts can never make themselves admin (the rules block it), so the first admin is set by hand:

1. Firebase console → **Firestore → Data** → `users` → click your document
   (the one with your email).
2. Click the field **role** (it says `orgAdmin`, or `coordinator` on older accounts), change the value to **`admin`** → **Update**.
3. Go back to the app and refresh the page (`F5`). **Admin** now appears in the left menu.
4. Open **Admin → Institutions** and **approve** your own institution.

Because you also registered an institution in Step 7, your account works like the demo login:
platform admin + admin of your school, so it reaches every feature.

## Step 9: Test it with a second person

Use a second browser window in **Incognito/Private mode** (or another computer or phone) as a student:

1. In your normal window: **My institution** → copy the **invite code** (6 letters).
2. In the Incognito window: **Get started** → **Join as a member** → paste the invite code → create the account.
3. Normal window: **Create event** (make it Public) → publish it.
4. Incognito window: open the event → **Register**.
5. Normal window: event → **Participants** → **Approve**.
6. Both windows: open the event **Chat** and send messages. They appear live in both windows,
   translated into each reader's language.
7. Try **Continue with Google** on the sign-in page too. Google users are asked to finish their
   profile once (name, language, invite code).

If all of this works, Firebase is fully connected.

## Step 10: Put the app online with Firebase Hosting

Firebase Hosting is free on the Spark plan and gives you an address like
`https://your-project-id.web.app`. The project is already set up for it (`firebase.json`),
so **do not run `firebase init`** (it can overwrite those settings).

**Once per computer:**

1. Install the Firebase command line tool:

   ```bash
   npm install -g firebase-tools
   ```

   > Windows: if PowerShell (the VS Code terminal) says *"firebase.ps1 cannot be loaded because
   > running scripts is disabled"*, run this once and then try again:
   > `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (answer `Y`).
   > Or use **Command Prompt** instead of PowerShell.

2. Sign in with the same Google account you used for the Firebase console:

   ```bash
   firebase login
   ```

   A browser window opens: choose your account and click **Allow**.
   (If it asks about collecting usage information, either answer is fine.)

**Once per project folder:**

3. Connect the folder to your Firebase project:

   ```bash
   firebase use --add
   ```

   Pick your project with the arrow keys and press Enter, then type `default` as the alias.
   This creates a small file `.firebaserc`. Commit it, so your teammates can skip this step.

**Every time you want to update the live site:**

4. Make sure `.env.local` has your Firebase keys (Step 3), then run:

   ```bash
   npm run deploy
   ```

   This checks your keys, builds the app and uploads it together with the Firestore rules.
   At the end it prints **Hosting URL: https://your-project-id.web.app**. Open it: the site
   is live, without the "Demo mode" label.

Sign-in works on the `.web.app` and `.firebaseapp.com` addresses automatically. If you host the
site somewhere else (for example Vercel or Netlify), add that address in
**Authentication → Settings → Authorized domains**.

> The keys are built into the site, so whoever runs `npm run deploy` needs `.env.local`.
> `npm run deploy` refuses to run without it, so the demo version can't go online by mistake.

## Step 11: Deploy automatically when a pull request is merged into `main`

The file `.github/workflows/firebase-deploy.yml` lets **GitHub Actions** do Step 10 for you.
Every time a pull request is merged into `main`, GitHub runs the tests, builds the site and
deploys it with the Firestore rules, exactly like `npm run deploy`. It takes about 2 to 3 minutes.
Pushing to `dev-lahiru` (or any other branch) does **not** change the live site.
You can still run `npm run deploy` by hand whenever you want.

GitHub's computer does not have your `.env.local` and is not signed in to Firebase, so it needs
2 **secrets** (hidden values saved in the repository settings):

| Secret name | What goes in it |
| --- | --- |
| `ENV_LOCAL` | Everything in your `.env.local` file |
| `FIREBASE_SERVICE_ACCOUNT` | The key file (JSON) of a "robot" Google account that is allowed to deploy |

Do 11.1 and 11.2 **once**. After that every merge deploys by itself.

### 11.1 Create the deploy account (service account) and download its key

Do this with the Google account that created the Firebase project.

1. Open <https://console.cloud.google.com/iam-admin/serviceaccounts> and sign in with that account.
   (Every Firebase project is also a Google Cloud project, so it is already there.)
2. At the top of the page, click the **project picker** and choose your Firebase project.
   Its ID is in the `.firebaserc` file in the project folder (for example `unity-events-16ecd`).
   **Do not create a new project here.** If you don't see it, open the **All** tab of the picker
   or search for the ID. The account must be made inside the Firebase project: its email must end
   with `@<that ID>.iam.gserviceaccount.com`.
3. Click **+ Create service account**.
4. **Service account name:** `github-deploy`. Click **Create and continue**.
5. **Permissions:** click **Select a role**, type the role name in the filter box and click it.
   Then click **+ Add another role** for the next one. Add all 4:

   | Role | Why | ID (type this if the name is not found) |
   | --- | --- | --- |
   | **Firebase Hosting Admin** | upload the website | `firebasehosting.admin` |
   | **Firebase Rules Admin** | publish `firestore.rules` | `firebaserules.admin` |
   | **Cloud Datastore Index Admin** | `firebase deploy` checks this permission whenever Firestore is deployed | `datastore.indexAdmin` |
   | **Service Usage Consumer** | lets `firebase deploy` check that the Firebase APIs are switched on | `serviceusage.serviceUsageConsumer` |

   Click **Continue**, then **Done**.
6. In the list, click the new account (`github-deploy@...iam.gserviceaccount.com`).
7. Open the **Keys** tab → **Add key** → **Create new key** → choose **JSON** → **Create**.
   A `.json` file downloads to your computer (usually into **Downloads**).

> **This JSON file works like a password.** Never put it in the project folder, never commit it,
> never post it in a group chat. After 11.2 you can delete it from Downloads.
> If it ever leaks: open the account's **Keys** tab, delete that key and make a new one (then
> update the secret in 11.2).

### 11.2 Add the 2 secrets on GitHub

You need the **Settings** tab of the repository. The repository belongs to **Sandamini034**.
GitHub lets collaborators add secrets, so try it yourself first. If you don't see **Settings**,
ask Sandamini034 to do this part (give them the JSON file and `.env.local` privately, not in a group).

1. Open <https://github.com/Sandamini034/unity-events> → **Settings** (in the menu under the
   repository name; if you don't see it, click **⋯** first).
2. Left menu: **Secrets and variables** → **Actions**.
3. On the **Secrets** tab, click **New repository secret**.
4. **Name:** `FIREBASE_SERVICE_ACCOUNT`
   **Secret:** open the downloaded `.json` file with Notepad or VS Code, `Ctrl+A`, `Ctrl+C`,
   and paste everything (from the first `{` to the last `}`). Click **Add secret**.
5. Click **New repository secret** again.
   **Name:** `ENV_LOCAL`
   **Secret:** open `.env.local` in VS Code, `Ctrl+A`, `Ctrl+C`, paste. Click **Add secret**.
   (Make sure it does **not** contain `VITE_FIREBASE_EMULATORS=true`.)

Type the names exactly like this, in capital letters. GitHub never shows a secret again after
you save it. To change one later (for example after you change `.env.local`), click the pencil
icon next to it and paste the new value.

### 11.3 Use it

1. Merge into `main` as usual: on GitHub, open a pull request from `dev-lahiru` to `main` →
   **Merge pull request** → **Confirm merge**.
   The workflow file reaches `main` with this first merge, so (if you did 11.1 and 11.2 first)
   this merge is already deployed.
2. Open the **Actions** tab of the repository. You see a run called **Deploy to Firebase**:
   a yellow dot means it is running, a green ✓ means the new version is live, a red ✗ means it failed.
   Click the run → **Build and deploy** to see every step. The last step ends with
   `Hosting URL: https://your-project-id.web.app`.
3. To deploy `main` again without a new merge: **Actions** → **Deploy to Firebase** (left list) →
   **Run workflow** → **Run workflow**.

A run that fails before its last step changes nothing on the live site. See the table below.

---

## Troubleshooting

| What you see | What to do |
| --- | --- |
| Still says **Demo mode** | `.env.local` must be in the project folder (next to `package.json`), named exactly `.env.local`, with names starting `VITE_FIREBASE_`. Then restart `npm run dev`. |
| "Firebase is not set up correctly. Check the keys..." | A value in `.env.local` is wrong or has quotes/spaces. Copy them again from **Project settings → Your apps**. |
| "This sign-in method is not turned on yet" | Do Step 4 for that method (Email/Password or Google). |
| "You do not have permission to do that" or nothing loads after sign-in | The rules are not published: do Step 6. For the Admin page, check Step 8. |
| "Sign-in is not allowed from this web address yet" | Add the website address in **Authentication → Settings → Authorized domains**. `localhost` is allowed by default. |
| Google window closes or is blocked | Allow pop-ups for the site. If pop-ups are blocked, the app switches to a full-page Google sign-in by itself. |
| "For your safety, please sign out, sign in again..." when deleting an account | Firebase only allows deleting an account a few minutes after signing in. Sign out, sign in, then delete. |
| A teammate's app shows different data | Their `.env.local` points to a different project. Everyone must use the same 6 values. |
| Blank page after a new deploy, and the console (`F12`) says "Failed to fetch dynamically imported module" or "MIME type of text/html" | The browser still had the previous version open or cached. Press `Ctrl + Shift + R`. The app now reloads itself once when this happens, and `firebase.json` tells browsers to always check for a new `index.html`. |

### Automatic deploy (GitHub Actions, Step 11)

Open the failed run on the **Actions** tab and look for the red step.

| What you see | What to do |
| --- | --- |
| "Not deploying: the service account in FIREBASE_SERVICE_ACCOUNT belongs to the Google Cloud project ..." | The service account was made in another Google Cloud project. Do Step 11.1 again with your Firebase project selected at the top, then put the new JSON key in the `FIREBASE_SERVICE_ACCOUNT` secret (pencil icon → paste → **Update secret**) and re-run. |
| "Missing GitHub secret(s): ..." | Add the secret it names (Step 11.2). The names must be exactly `ENV_LOCAL` and `FIREBASE_SERVICE_ACCOUNT`. |
| "Run the tests" is red | A unit test failed. Run `npm test` on your computer, fix it, and merge again. Nothing was deployed. |
| "Not deploying: VITE_FIREBASE_... missing" | The `ENV_LOCAL` secret is empty or incomplete. Paste the whole `.env.local` again (Step 11.2). |
| "Sign in to Google Cloud" is red, or it mentions `credentials_json` / JSON | The `FIREBASE_SERVICE_ACCOUNT` secret is not the complete JSON file. Paste the whole file again, from `{` to `}`. |
| "Failed to get Firebase project ... make sure the project exists and your account has permission", "Authorization failed. This account is missing the following required permissions", or "HTTP Error: 403" | The service account has no roles (or not all 4) in your Firebase project. This happens when step 5 of 11.1 was skipped, or the account was made in another project. Copy `client_email` from the JSON key file. Open Google Cloud console → **IAM & Admin → IAM** with your Firebase project selected → **Grant access** → paste that email in **New principals** → add the 4 roles from step 5 of 11.1 → **Save**. Wait 2 minutes, then open the failed run → **Re-run jobs → Re-run failed jobs**. |
| **Create new key** is greyed out, or "key creation is disabled" | This happens with school or work Google accounts. Use the personal Google account that owns the Firebase project. |
| No run appears on the **Actions** tab after a merge | The workflow file is not on `main` yet (merge `dev-lahiru` into `main` first), or Actions are turned off (the owner, Sandamini034, can switch them on in **Settings → Actions → General → Allow all actions**). |

## Switching back to demo mode

Rename `.env.local` to `.env.local.off` and restart `npm run dev`. Rename it back to use Firebase again.

## For testing without the real project (optional)

The app can also run against the **Firebase Emulator Suite** on your computer (needs Java and
`firebase-tools`):
in `.env.local` set `VITE_FIREBASE_PROJECT_ID=demo-unityevents`, any `VITE_FIREBASE_API_KEY`
(for example `fake`) and `VITE_FIREBASE_EMULATORS=true`, then run `npm run emulators` in one
terminal and `npm run dev` in another. Accounts and data there are thrown away when the emulators stop.


testing github workflow
