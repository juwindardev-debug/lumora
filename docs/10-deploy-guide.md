# Lumora — Deploy Guide (Neon + Netlify, free tier)

Step-by-step to take Lumora live at Rp0. Commands assume Windows PowerShell + `pnpm`.
The app is production-ready; only account credentials are needed.

## 0. Prerequisites
- A **Neon** account (free) and a **Netlify** account (free).
- GitHub repo for the code (create `juwindardev-debug/lumora` and push `main`).
- `npx netlify-cli` (no global install needed) — or the Netlify dashboard UI.

## 1. Database — Neon (US East / Ohio)
> Region **must** be US East (Ohio) to colocate with Netlify functions (lesson from #1/#2).

1. Neon console → **New Project** → region **AWS us-east-2 (Ohio)** → database name `lumora`.
2. Copy the **pooled** connection string (`...-pooler...neon.tech/lumora?sslmode=require`).
3. Apply schema + seed to Neon (small dataset, direct seed is fine):
   ```powershell
   powershell -NoProfile -File scripts/seed-remote.ps1 -DatabaseUrl "postgresql://USER:PASS@HOST/lumora?sslmode=require"
   ```
   This runs `pnpm db:migrate` then `pnpm db:seed` against Neon.
   (For larger datasets: seed locally, then `pg_dump` → `pg_restore` to avoid cross-continent inserts.)

## 2. Deploy — Netlify
1. Create the site from the GitHub repo (or `npx netlify-cli init` then `deploy`).
   `netlify.toml` is already configured (`@netlify/plugin-nextjs`, `SECRETS_SCAN_OMIT_KEYS="AUTH_URL"`).
2. **Environment variables** — set these in the **"Live app"** scope (NOT "Your computer"):
   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Neon pooled connection string (sslmode=require) |
   | `AUTH_SECRET` | a long random string (`openssl rand -base64 32`) |
   | `AUTH_URL` | the final site URL, e.g. `https://lumora-xxxx.netlify.app` |
   | `PLATFORM_COMMISSION_BPS` | `1000` (10% default) |
3. **Deploy**. Confirm the build uses `pnpm build` (from `netlify.toml`).
4. **Make the site Public**: Netlify → Site configuration → **Access & security / Who can see it** → **Public**.

## 3. Smoke test the live site
```powershell
powershell -NoProfile -File scripts/smoke-live.ps1 -BaseUrl "https://lumora-xxxx.netlify.app"
```
Checks: public pages 200, security headers, search API, and buyer/vendor/admin logins.
(If `AUTH_URL` differs from the real URL, login redirects go to the wrong host — fix `AUTH_URL`.)

## 4. Measure performance
- Landing **LCP** (Chrome DevTools Lighthouse / WebPageTest) — target < 2.5 s.
- App TTFB (e.g. `/shop`, `/vendor`) — expect a few hundred ms with US-East colocation.
- Confirm the heavy 3D/GSAP/Lenis chunks load lazily (they are not in the initial HTML scripts).

## 5. Capture showcase assets
```powershell
$env:BASE_URL="https://lumora-xxxx.netlify.app"; node scripts/screenshots.mjs
```
Writes `docs/screenshots/*.png` (14 screens, dark + light).

## Demo accounts (all password `Password123!`)
- Admin — `admin@lumora.test`
- Buyer — `buyer@lumora.test`
- Vendor — `vendor.atelier@lumora.test`

## Troubleshooting (from prior projects)
- **Login bounces to `localhost`** → `AUTH_URL` in Netlify "Live app" doesn't match the site URL.
- **Secrets scan fails on build** → keep `SECRETS_SCAN_OMIT_KEYS="AUTH_URL"` in `netlify.toml`.
- **Site returns "Not found" / login wall** → site not set to Public.
- **Slow first query** → DB region isn't US East, or you used the direct (non-pooled) host under serverless.
