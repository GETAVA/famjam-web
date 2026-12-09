# FamJam (web pilot)

A private, family-only space for photos, videos and chat — built as a mobile-first web app
that families can add to their phone's home screen.

**Stack:** Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (sign-in, database, storage, live chat) · Vercel

## What's in this version

- Email magic-link sign-in (plus a typed code for people who open the email on another device)
- Create a family, invite by text message (`joinfamjam.com/join/<code>`), up to 10 members on Free
- Kid profiles managed by a parent (kids don't log in)
- Home feed: photo/video posts, hearts, comments
- Live family chat
- Family page: members, invites, switch between families, sign out
- Privacy enforced in the database: each family can only ever see its own data
  (see `supabase/migrations/`)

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

### 2. Vercel
1. **Add New → Project** → import `GETAVA/famjam-web` (framework: Next.js, no other settings).
2. **Settings → Environment Variables** (Production, Preview and Development):
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase *publishable* (or *anon*) key. **Never** the secret/service_role key.
   - `NEXT_PUBLIC_SITE_URL` — `https://joinfamjam.com`
3. **Settings → Domains** → add `joinfamjam.com` (and `www.joinfamjam.com` → redirect to it).
4. Redeploy.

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
