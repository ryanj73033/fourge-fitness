# Launching FORGE as its own app

This guide covers two phases, which share the same accounts and data:

- **Phase 1 is the web app**, at your own link. Anyone can sign up with their email and add it to their phone's home screen.
- **Phase 2 is the App Store**. The Expo app in `mobile/` connects to the same backend.

FORGE has three parts:

| Piece | What it does | Service | Cost to start |
|---|---|---|---|
| `web/` | The app people open | Vercel (or Netlify / Cloudflare Pages) | Free tier |
| Database and sign-in | Accounts, everyone's data | Supabase | Free tier |
| `supabase/functions/forge` | Holds your Claude API key; runs Snap meal, Chef mode and Coach | Supabase Edge Functions | Free tier; AI usage is billed by Anthropic per request |

Your Claude API key never goes into the app. It lives only on the server.

---

## Phase 1: the web app (about 1 hour)

### 1. Create the Supabase project
1. Sign up at **supabase.com**, then click **New project**. Pick a region near your users and save the database password.
2. Open **SQL Editor**, paste in `supabase/migrations/0001_forge_init.sql`, and click **Run**. This creates the data tables and the rules that let each user see only their own data.
3. Go to **Authentication → Sign In / Providers** and make sure **Email** is on.
4. Go to **Authentication → Email Templates → Magic Link** and add the sign-in code to the email, for example:
   `<p>Your FORGE code: <strong>{{ .Token }}</strong></p>`
   FORGE signs people in with a 6-digit code because codes work inside the home-screen app; links open in Safari instead.
5. Go to **Authentication → URL Configuration** and set **Site URL** to your app's address. Add it after step 3 if you don't have it yet.
6. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key.

### 2. Deploy the AI server function
On your computer (Mac or PC), with Node.js installed:
```bash
npm install -g supabase            # or: brew install supabase/tap/supabase
git clone https://github.com/ryanj73033/fourge-fitness && cd fourge-fitness
supabase login
supabase link --project-ref YOUR_PROJECT_REF     # the ref is in your Project URL
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase secrets set FORGE_DAILY_AI_LIMIT=60     # optional: AI calls per user per day
supabase functions deploy forge
```
Get the API key at **console.anthropic.com**, and **set a monthly spend limit there** so costs can't surprise you.

### 3. Point the app at your backend
Edit `web/config.js` and paste in the two values from step 1.6:
```js
window.FORGE_CONFIG = { supabaseUrl: 'https://xxxx.supabase.co', supabaseAnonKey: 'eyJ...' };
```
Commit and push. The anon key is designed to be public; row-level security protects the data.

### 4. Host it
1. Sign up at **vercel.com** with your GitHub account.
2. Click **Add New → Project**, then import **fourge-fitness**.
3. Set **Root Directory** to `web` and **Framework Preset** to **Other**, then click **Deploy**.
4. You get a link like `fourge-fitness.vercel.app`. Put it in Supabase's Site URL (step 1.5).
5. Optional: buy a domain such as `forgefit.app` and add it under Vercel → Project → **Domains**.

Every time you push to GitHub, Vercel updates the live app automatically.

### 5. Test before sharing
- Sign up with your own email and enter the code. Your data should appear on a second device after you sign in there.
- Try Snap meal, label scan, Chef mode and Coach.
- On an iPhone, open the link in Safari, tap **Share → Add to Home Screen**, and check that it opens full-screen.
- Go to **Profile → Account → Delete my account** with a test account and confirm the user is gone in Supabase.
- Fill in every `[BRACKETED]` item in `web/privacy.html` and `web/terms.html`. Have a lawyer review them if you can.

### 6. Share it
Send people the link. Each person signs up with their email and has their own private data.

---

## Phase 2: the App Store

The Expo app in `mobile/` currently saves data on the phone and uses each person's own API key. To publish it:

1. **Connect it to the same backend.** Swap `mobile/src/store.js` and `mobile/src/api.js` to use Supabase sign-in, the `user_docs` table and the `forge` function, the same way the web app does. Then web and iPhone share one account. (Ask Claude to do this step.)
2. **Join the Apple Developer Program** ($99/year).
3. Set `ios.bundleIdentifier` in `mobile/app.json` to your own ID (for example `com.yourname.forge`), and add the app icon from `web/icons/`.
4. Install EAS with `npm i -g eas-cli`, then run `eas login`, `eas build -p ios` and `eas submit -p ios`. EAS builds in the cloud, so no Mac is needed.
5. In App Store Connect, add screenshots, a description, your privacy policy URL (`https://YOUR-SITE/privacy.html`) and the "App Privacy" answers (health and fitness data, email, linked to the user, not used for tracking).
6. Apple review usually takes a few days. Apple requires in-app account deletion, which is already built in, and wants health claims kept modest.

---

## Costs at a glance
- **Hosting and database:** free tiers are enough to start. Check each provider's plan limits as users grow, and their terms if you start charging.
- **AI:** Anthropic bills per request. The daily per-user limit (`FORGE_DAILY_AI_LIMIT`) and your console spend limit cap it.
- **App Store:** $99/year once you reach Phase 2.
- **Domain:** optional, usually about $10–20/year.
