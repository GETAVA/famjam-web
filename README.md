# FamJam (web pilot)

A private, family-only space for photos, videos and chat — built as a mobile-first web app
that families can add to their phone's home screen.

**Stack:** Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (sign-in, database, storage, live chat) · Vercel

## What's in this version

- Email magic-link sign-in (plus a typed code for people who open the email on another device)
- Create a family, invite by text message (`joinfamjam.com/join/<code>`), up to 15 members on Free
- Kid profiles managed by a parent (kids don't log in)
- Home feed: photo/video posts, hearts, comments
- Live family chat
- Family page: members, invites, switch between families, sign out
- Privacy enforced in the database: each family can only ever see its own data
  (see `supabase/migrations/`)
- One-tap "About you" step after sign-in (age range, family role, gender, how they heard)
- Usage tracking (what kind of action and when, never content) and an admin metrics
  dashboard at `/admin` with CSV and PDF reports

## One-time setup

### 1. Supabase
1. **SQL Editor → New query**: paste all of `supabase/migrations/20261209000000_init.sql` and click **Run**.
2. **Authentication → URL Configuration**
   - Site URL: `https://joinfamjam.com`
   - Redirect URLs: add `https://joinfamjam.com/**`, `https://*.vercel.app/**` and `http://localhost:3000/**`
3. **Authentication → Emails (Email Templates)**: for both **Magic Link** and **Confirm signup**,
   set the subject to `Your FamJam sign-in link` and paste the body from
   `supabase/email-templates/magic-link.html`.
4. Before real families join: **Authentication → Emails → SMTP Settings** — connect Resend
   (sender `hello@joinfamjam.com`). Supabase's built-in email is rate-limited and meant for testing.

### Admin dashboard (metrics for investors)
1. **SQL Editor → New query**: paste all of `supabase/migrations/20261210000000_analytics.sql` and **Run**.
2. Sign in to FamJam once with your own email, then run this in the SQL Editor (use your email):
   ```sql
   insert into public.app_admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
3. Open `https://joinfamjam.com/admin` (there's also a link at the bottom of the Family tab, only visible to admins).
   - Date range: last 7/30/90 days, 12 months, all time, or custom dates
   - **Download PDF report** prints the whole dashboard; **CSV** buttons download each table for Excel/Sheets
   - Everyone else gets "page not found" at `/admin`

What's tracked: sign-ups, About-you answers, approximate state (from the network), device, home-screen
installs, visit length, screens opened, and each action type (posts, photos, videos, comments, hearts,
messages, invites, kid profiles, plan changes). Never the content of photos, posts or messages.

### Family limits (2 free, then Unlimited)
1. **SQL Editor → New query**: paste and run `supabase/migrations/20261211000000_family_limits.sql`.
2. Everyone can be in 2 families for free (started or joined). A third shows the Unlimited screen,
   which records interest until payments are built. To give someone Unlimited by hand:
   ```sql
   insert into public.account_plans (user_id, plan)
   select id, 'unlimited' from auth.users where email = 'person@example.com'
   on conflict (user_id) do update set plan = 'unlimited', updated_at = now();
   ```

### Profile photos & icons
**SQL Editor → New query**: paste and run `supabase/migrations/20261212000000_avatars.sql`.
People add a photo or pick an icon + color from the Family tab (Edit next to their name);
parents can do the same for kid profiles. Photos are stored privately in each family's folder.

### Weekly photo challenge (Games tab)
**SQL Editor → New query**: paste and run `supabase/migrations/20261213000000_photo_challenge.sql`.
A new prompt every Monday (Central time, list in `src/lib/challenge.ts`); one entry per person,
one vote per person per week (not for yourself); last week's winner is shown on the Games tab.

### Free member limit (15)
**SQL Editor → New query**: paste and run `supabase/migrations/20261214000000_free_member_limit_15.sql`.
Free families can have up to 15 members, kid profiles included.

### Sign-up sources (which posts bring people in)
**SQL Editor → New query**: paste and run `supabase/migrations/20261215000000_signup_sources.sql`.
Tag every link you post: `joinfamjam.com/?src=tiktok&c=whatis` (`src` = platform, `c` = which post or video;
`utm_source` / `utm_campaign` / `utm_content` also work). The admin dashboard's "Where sign-ups come from"
shows link visits, sign-ups, and how many got into a family, by platform and by post.
People who join through a family invite link are counted as "Family invite link".

### 2. Vercel
1. **Add New → Project** → import `GETAVA/famjam-web` (framework: Next.js, no other settings).
2. **Settings → Environment Variables** (Production, Preview and Development):
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase *publishable* (or *anon*) key. **Never** the secret/service_role key.
   - `NEXT_PUBLIC_SITE_URL` — `https://joinfamjam.com`
3. **Settings → Domains** → add `joinfamjam.com` (and `www.joinfamjam.com` → redirect to it).
4. Redeploy.

## Notifications, leaving a family, deleting an account, stickers
1. **SQL Editor → New query**: paste and run `supabase/migrations/20261216000000_notifications_leaving_stickers.sql`.
2. **Vercel → Settings → Environment Variables** (Production and Preview), then redeploy:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`: the notification keys
     (make a new pair with `npx web-push generate-vapid-keys`; changing them later means everyone turns notifications on again)
   - `SUPABASE_SECRET_KEY`: Supabase → Project Settings → API Keys → **secret** key (`sb_secret_…`, or the legacy
     `service_role` key). Server only: never put it in a `NEXT_PUBLIC_` variable.
   - `CRON_SECRET`: any random string of 16+ characters. Vercel sends it to the hourly job.
3. The hourly job (`vercel.json` → `schedules.notifications`) sends quiet-hours summaries and the
   Monday "new challenge" / Sunday "last day" notifications.

Notifications work on Android right away and on iPhone (iOS 16.4+) once FamJam is added to the Home Screen;
the Family tab walks people through it. Each person chooses any time / only certain hours / off, and which kinds.

Leaving a family asks whether to keep or remove what the person shared. The admin hands over the admin role
first, or deletes the family if no other adult is left. "Delete my account" (bottom of the Family tab) deletes
the account and everything the person shared; files are removed from storage.

Stickers: the FamJam pack is drawn in code (`src/lib/stickers.ts`, words from the i18n files). Families can make
their own round photo stickers in the chat; they're stored in `<family>/stickers/` and only that family sees them.
People can also send photos in the chat (`<family>/chat/`).

## Friend groups and titles
**SQL Editor → New query**: paste and run `supabase/migrations/20261217000000_friend_groups.sql`.
A space is a family or a friend group (`families.kind`). Free: 2 families + 2 friend groups. Groups say "group"
instead of "family" everywhere (`src/lib/i18n/groups.ts`), have their own photo challenges, and no kid profiles.
Members have fun titles (`src/lib/titles.ts`): pick your own, anyone in the space can change it, groups can make
custom ones. Friend-group members start as "Friend"; families start with no title.

## Stickers in the feed
**SQL Editor → New query**: paste and run `supabase/migrations/20261218000000_feed_stickers.sql`.
Comments can be a sticker (smiley next to the comment box). Hold the Love button, or tap the smiley next to it,
to react with a sticker: one per person per post, shown under the post with counts.

## English / Español
Every screen families see is in English and Spanish. FamJam opens in Spanish when the phone is set
to Spanish, and anyone can switch with the English / Español button (top of the public pages, and
"Language · Idioma" on the Family tab). Text lives in `src/lib/i18n/en.ts` and `es.ts`, which must have the same keys.
The admin dashboard stays in English. The sign-in email is bilingual: re-paste
`supabase/email-templates/magic-link.html` into Supabase after changing it.

## Local development

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev                  # http://localhost:3000
```

Regenerate app icons after changing the logo: `node scripts/make-icons.mjs`.

## Project layout

```
src/app/(app)/        signed-in screens: home (feed), chat, family, post/new
src/app/login, auth/  magic-link sign-in
src/app/join/[code]   invite landing page
src/app/welcome       create your family
src/lib/              Supabase clients, family/session helpers
src/proxy.ts          keeps sessions fresh; sends signed-out visitors to /login
supabase/             database migration + email template
```
