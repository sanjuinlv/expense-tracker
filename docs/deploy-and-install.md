# Deploy to Vercel and install on a phone

The app runs on a server (Server Actions, Supabase auth in `src/proxy.ts`), so it is deployed to
Vercel and installed on the phone as a web app from the browser. There is no app store and no app file to build.

The install setup is already in the code:

| File | What it does |
|---|---|
| `src/app/manifest.ts` | Web app manifest, served at `/manifest.webmanifest`: name, icons, colours, full-screen display, shortcuts |
| `public/icon-192.png`, `public/icon-512.png` | App icons (white ₹ on indigo), also used as the maskable Android icon |
| `src/app/apple-icon.png` | 180×180 iPhone home-screen icon |
| `src/app/layout.tsx` | `appleWebApp` metadata, so the app opens full-screen on iPhone |
| `src/proxy.ts` | The matcher skips `manifest.webmanifest` and image files, so the browser can read them before sign-in |

---

## Part 1: Deploy to Vercel (first time)

### 1. Import the repository

1. Go to https://vercel.com and sign up with **Continue with GitHub** on the free **Hobby** plan.
2. Click **Add New… → Project**.
3. Find **`sanjuinlv/expense-tracker`** and click **Import**. If it isn't listed, click
   **Adjust GitHub App Permissions** and give Vercel access to the repository.

### 2. Check the project settings

- **Framework Preset:** Next.js (detected automatically)
- **Root Directory:** `./`
- **Build Command:** leave the default (`next build`). Don't use `npm run dev`.

### 3. Add the environment variables

Under **Environment Variables**, add these two. Copy the values from `.env.local`, or from the Supabase
dashboard under **Project Settings → API Keys**.

| Name | Example value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |

> These are built into the app when it is deployed. If you add or change them later, redeploy:
> **Deployments → ⋯ → Redeploy**.

### 4. Deploy

Click **Deploy** and wait 1–2 minutes for the build. Copy the **production URL**, the short one, such as
`https://expense-tracker-abc.vercel.app`. You can rename it under **Settings → Domains**.

### 5. Point Supabase at the new URL

In the Supabase dashboard open **Authentication → URL Configuration**:

- **Site URL:** your Vercel URL
- **Redirect URLs:** add `https://<your-vercel-url>/auth/callback`

Skip this step and sign-up confirmation emails will link to `localhost`.

### 6. Test on your computer

Open the Vercel URL, sign in and add a test expense. It uses the same Supabase database as local
development, so your existing data is there.

---

## Part 2: Install on an Android phone

1. Open **Chrome** on the phone and go to the Vercel URL. Use the `https://` address, not
   `localhost` or the computer's IP address.
2. Sign in.
3. Tap the **⋮** menu (top right), then **Install app**. Chrome may show an install banner at the bottom
   instead. On some phones the option is called **Add to Home screen**; choose **Install** if asked.
4. Confirm with **Install**. The **Expenses** icon appears on the home screen and in the app drawer.
5. Open it from the icon. It runs full-screen with no address bar, and you stay signed in.
6. Long-press the icon to use the **Add expense** and **Insights** shortcuts.

To uninstall, long-press the icon and choose **Uninstall**, or go to **Settings → Apps**.

## Install on an iPhone

1. Open the Vercel URL in **Safari**. Other browsers on iPhone may not offer the option.
2. Sign in.
3. Tap **Share** (the square with an arrow), then **Add to Home Screen**, then **Add**.
4. Open it from the **Expenses** icon. It runs full-screen.

iPhone doesn't support the long-press shortcuts. To remove the app, long-press the icon and choose **Remove App**.

---

## Updating the app

Every `git push` to `main` makes Vercel redeploy on its own. The installed app picks up the new
version the next time it is opened. You never need to reinstall.

## Optional: turn off new sign-ups

The app is for personal use, so you can stop strangers who find the URL from creating accounts. In Supabase,
open **Authentication → Sign In / Providers** and turn off **Allow new users to sign up**.

- You still sign in with your existing email and password, and you stay signed in on the phone.
- Anyone who uses **Sign up** gets an error such as "Signups not allowed for this instance".
- Before turning it off, check that your account works on the Vercel URL.
- To add another account later, use **Authentication → Users → Add user** in Supabase.
- The app has no "Forgot password" link. To reset your password, use
  **Authentication → Users → (your user) → Send password recovery** in Supabase.

## Troubleshooting

| Problem | Fix |
|---|---|
| No **Install app** option in Chrome | Use the production `https://` URL in Chrome itself, not a browser built into another app (WhatsApp, Gmail). Reload the page once. |
| Build fails on Vercel | Check the build log. Run `npm run build` locally to reproduce. |
| Login fails or the site shows a Supabase error | Check that both environment variables are set in Vercel, then redeploy. |
| Confirmation email links to `localhost` | Set **Site URL** and **Redirect URLs** in Supabase (Part 1, step 5). |
| Old version still shows on the phone | Close the app fully and reopen it. Pages load from the server, so new deploys show on the next launch. |
| App doesn't load without internet | Expected: the app has no offline mode. |
