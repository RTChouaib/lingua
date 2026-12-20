# Lingua — articles into German lessons

> **Status: code-complete scaffold, NOT yet built or run end to end.**
> It was written in an environment without package installs. Only the dependency-free modules
> (`ssrf`, `srs`, `plans`) were compiled and tested (15 passing tests). Everything else —
> Next.js pages, Drizzle schema/migrations, Better Auth, Polar, the DeepSeek pipeline — has never been
> compiled. Expect type errors and small SDK-signature mismatches on first `pnpm typecheck`.

## First run
```bash
pnpm install
cp env.example .env.local        # fill in every value
pnpm db:generate                  # creates ./drizzle migrations from src/db/schema.ts (commit them)
pnpm db:migrate
pnpm typecheck && pnpm test && pnpm build
```
Better Auth tables are declared by hand in `src/db/schema.ts`; if its CLI (`npx @better-auth/cli generate`)
reports a column difference for your installed version, align the schema before migrating.
The Better Auth `rate_limit` table is declared in the schema; the app's own limiter uses `app_rate_limit`.

## Environment variables (names only)
`APP_URL`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `DEEPSEEK_API_KEY`, `AI_BASE_URL`, `AI_MODEL_FAST` (deepseek-flash), `AI_MODEL_STRONG` (deepseek-v4-pro), `AI_PRICE_FAST`/`AI_PRICE_STRONG` (USD per 1M tokens, "in,out"),
`POLAR_ENV` (`sandbox`|`production`), `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`,
`POLAR_PRODUCT_MONTHLY_ID`, `POLAR_PRODUCT_YEARLY_ID`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAILS` (defaults to rtchouaib@gmail.com).
No `NEXT_PUBLIC_*` secrets exist. Config is validated by `src/lib/env.ts` on first use.

## Polar setup (manual)
1. Create an organisation in the Polar **sandbox**. Create two recurring products: Pro Monthly €5.99, Pro Yearly €49. Copy their IDs.
2. Create an organisation access token (scopes: checkouts, customers, customer sessions, subscriptions read).
3. Webhooks → add endpoint `https://<domain>/api/polar/webhook`, subscribe to all `subscription.*` events, copy the secret.
4. Enable the customer portal for the organisation.
5. Repeat in **production** with separate token, secret and product IDs. Never reuse sandbox credentials.

## Architecture
- **Auth**: Better Auth, passwordless email codes (6 digits, 10 min, 5 attempts, sent via Resend; per-address and per-IP limits), 14-day sessions, HttpOnly/SameSite=Lax cookies. `middleware.ts` is only an optimistic redirect; every route calls `requireUser()`.
- **Ownership**: `src/lib/dal.ts` — all private reads scope by `user_id` and return 404 for foreign IDs. Exercises resolve ownership via their lesson. Answers/rubrics are stripped from DTOs until answered.
- **Import**: `ssrf.ts` (IP/host rules, IPv6-mapped/NAT64/6to4 handled) + `fetch-article.ts` (DNS-pinned connect, per-hop revalidation, 2 MB cap, content-type allowlist, timeouts) + `extract.ts` (Readability on a non-script-running JSDOM, sanitize-html).
- **AI pipeline** (`pipeline.ts`): analysis (fast model) → expressions → comprehension → vocabulary → production (strong model). Zod-validated JSON, one self-repair retry, grounding checks (context sentences and evidence must appear verbatim in the article), duplicate removal, per-stage persistence for resume. Article/answer text is delimited as untrusted data under a fixed system guard.
- **Quota**: charged only on success, once per lesson (`usage_lesson_once_uq`), under a per-user advisory lock. Admission counts in-flight lessons. Request dedupe via `(user_id, request_key)`.
- **Billing**: access comes only from verified webhooks (`/api/polar/webhook`): signature check → event-id insert + state upsert in one transaction → older `modifiedAt` events can't overwrite newer state. The success URL grants nothing.
- **Jobs**: generation runs via `after()` with `maxDuration = 300`; retry resumes from the last stage. If that proves too tight on your Vercel plan, move `runLesson` to a queue (Inngest/QStash) — it is already idempotent.
- **Retention**: `/api/jobs/purge` (daily cron) deletes articles older than 180 days.

## Known gaps / remaining work
- Nothing has been run: build, migrations, UI inspection at 1440/1024/390 px, API/integration tests, and Polar sandbox flows (success, duplicate, bad signature, cancel, expire, failed payment, reactivate, annual) are all **untested**.
- Polar SDK call shapes (`checkouts.create`, `customerSessions.create`, `validateEvent`, payload field names) were written from memory of the docs and must be verified against the installed version; `portal/route.ts` contains an `as never` cast to be removed once types are checked.
- Login emails need a Resend account with `by-rtc.com` (or another sending domain) verified; until `RESEND_API_KEY`/`EMAIL_FROM` work, nobody can sign in.
- Vercel Web Analytics is included (enable it in the Vercel project's Analytics tab). Error monitoring (Sentry) is not integrated; usage + AI cost rows are recorded in `usage_record` (`ai_tokens`, `cost_micro_usd`) but there is no admin report yet.
- AI cost tracking shows $0 until you set `AI_PRICE_FAST` / `AI_PRICE_STRONG` from DeepSeek's pricing page. DeepSeek model names change; confirm `deepseek-flash` / `deepseek-v4-pro` still exist, and watch generation time with the pro model (the route allows 300 s).
- No Playwright/API test suite for auth, cross-user access, webhook handling or rate limits yet; no CSRF token beyond SameSite cookies and JSON-only bodies.
- Account deletion cascades user data in the database but does not cancel a Polar subscription; users are told to cancel first.
- Legal pages (Impressum, Datenschutz, AGB, Rückerstattung) are drafted from your fsp.by-rtc.com structure and adapted to Lingua; they are not lawyer-reviewed. Check the operator name/address in the Impressum.
- Landing page uses a clearly labelled example card, not real screenshots.

## Manual steps before real payments
Provision Postgres with backups (e.g. Neon/Supabase PITR) → set production env vars in Vercel → run migrations → create production Polar products/token/webhook → complete a sandbox purchase, cancel and portal round trip → add legal pages and an email provider → verify domain HTTPS.

## Deploy: GitHub → Vercel
1. Unzip, `git init`, commit, push to a new GitHub repo (`.env*` files are git-ignored).
2. Create a Postgres database (Neon or Supabase) and run migrations **once from your machine**:
   `pnpm install && DATABASE_URL=... pnpm db:generate && DATABASE_URL=... pnpm db:migrate`, then commit the generated `drizzle/` folder.
3. In Vercel: Import the repo (framework: Next.js). Add **every** variable from `env.example` under Settings → Environment Variables
   *before* the first deploy (the app validates them on startup). Use Polar **sandbox** values first, `APP_URL` = your Vercel URL.
4. Deploy. If the build reports TypeScript errors, copy them back to Claude — the code was never compiled before this point.
5. Point the Polar webhook at `https://<your-domain>/api/polar/webhook`.

## Admin
`/admin` (read-only) is available to verified emails listed in `ADMIN_EMAILS` (default `rtchouaib@gmail.com`): users, lessons, subscriptions, estimated MRR, AI cost (30 days and per completed lesson), failed generations and recent Polar webhooks. Everyone else gets a 404. It checks on the server; the nav link is cosmetic.

## Going live without sandbox
`POLAR_ENV=production` needs production-organisation values for the token, webhook secret and both product IDs. Because the payment path has never been run, do one real €5.99 purchase yourself, confirm Pro unlocks via the webhook (check Admin → Recent Polar webhooks), open the portal, cancel, and refund it in Polar.

## Database setup (use this)
Run `db/init.sql` once in your Postgres SQL editor (Neon: SQL Editor -> paste -> Run). It creates every table and is safe to re-run.
This replaces the `pnpm db:generate` / `db:migrate` steps above for the first setup. For later schema changes, use `pnpm drizzle-kit push` against your database.
