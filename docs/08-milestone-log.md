# Lumora — Milestone Log

Running log of what was built per milestone, decisions, and verification evidence.

---

## M0 — Fondasi ✅

**Goal:** repo, CI, design tokens (dark luxury), skema DB + migrasi, seed.

### Delivered
- **Project scaffold** (Next.js 15.5.29 · React 19 · Tailwind v4 · Drizzle · TS strict).
  Configs: `tsconfig.json`, `next.config.ts` (security headers), `postcss.config.mjs`,
  `eslint.config.mjs`, `.prettierrc.json`, `vitest.config.ts`, `playwright.config.ts`,
  `drizzle.config.ts`, `netlify.toml`, `.gitignore`, `.env.example`.
- **Dependency audit clean:** `pnpm audit --prod` = **0 vulnerabilities**.
  - `next-intl` pinned to **4.16.2** (3.x had 2 moderate advisories: open redirect +
    prototype pollution; patched in ≥4.9.2).
  - `postcss` override `>=8.5.34` (pnpm.overrides) — closes the known PostCSS advisory.
- **Design tokens (dark luxury, OKLCH)** in `src/app/globals.css`:
  bg/surface/surface-2/border/border-strong, fg/muted, gold/gold-foreground, violet,
  semantic success/info/warning/danger. Fraunces (display) + Inter (sans) + JetBrains
  Mono (mono) via `next/font`.
  - **Contrast gate green:** 15 pairs, 0 failing AA (gold-on-dark 10.34:1; fg 17.23:1;
    `border-strong` control boundary 3.51:1 UI). See `replica/design/tokens.json`.
- **Database schema — 13 tables** (`src/lib/db/schema.ts`):
  users, vendors, categories, products, product_images, reviews, addresses, orders,
  sub_orders, order_items, payouts, wishlist_items, audit_logs.
  Money = integer cents; commission = basis points (default 1000 = 10%).
- **Migrations applied** (`drizzle/0000_equal_stature.sql` + `drizzle/0001_constraints.sql`):
  - 18 CHECK constraints: stock ≥ 0, price ≥ 0, commission_bps ∈ [0,10000],
    `sub_orders.payout_cents = subtotal_cents - commission_cents`,
    `order_items.commission_cents ≤ line_total_cents`, review rating ∈ [1,5], etc.
  - Verified negative tests: inconsistent payout and negative stock are both **rejected**.
- **Domain money math** (`src/lib/domain/money.ts`): `lineCommissionCents`,
  `priceLine`, `priceSubOrder`, `priceOrderByVendor`, `formatIDR` — pure + unit-tested
  (9 tests, incl. AC-01 split-2-vendors case).
- **Auth primitive:** `src/lib/auth/password.ts` (Argon2id via hash-wasm).
- **Seed** (`scripts/seed.ts`, `scripts/reset.ts`): 1 admin, 3 vendors (2 active + 1
  pending), 5 users, 6 categories, 13 products, buyer address + wishlist + review,
  2 completed orders → 3 sub-orders, 3 pending payouts. Demo password `Password123!`.
- **CI** (`.github/workflows/ci.yml`): lint · typecheck · test · **contrast gate** ·
  parity report · build · `audit --prod`; plus E2E job (Postgres service, migrate+seed).

### Verification evidence
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm lint` | ✅ 0 problems |
| `pnpm test` | ✅ 9/9 passed |
| `pnpm build` | ✅ compiled; First Load JS shared **102 kB** (< 180 kB budget) |
| `pnpm audit --prod` | ✅ 0 vulnerabilities |
| contrast gate | ✅ 15 pairs, 0 failing AA |
| DB migrate | ✅ 13 tables + 18 CHECK constraints |
| seed integrity | ✅ multi-vendor order → 2 sub-orders; payout = subtotal − commission |

### Quality gates (replica-skill)
Integrated `replica/tools/{contrast,parity,imgdiff}.py` + runner `replica/run-gates.ps1`.
`parity.py` tracks the PRD feature matrix (`replica/recon/features.csv`, 49 items,
47 must-have). Baseline parity = 0/100 at M0 (expected — features land in M1+).

### Notes / decisions
- Local DB: `lumora` on docker `klinika-pg` (port 5433). Neon (US East/Ohio) at deploy.
- Seed on Neon: run locally then `pg_dump`/`pg_restore` (cross-continent inserts too slow).
- `python` alias is broken on this machine — use `py` locally; CI uses `python3`.

### Next (M1 — Auth & Roles)
Auth.js (credentials + Argon2id), roles customer/vendor/admin, vendor onboarding
(apply → pending → admin approve), RBAC server-side, base layouts, login/register/sell.

---

## M1 — Auth & Roles ✅

**Goal:** Auth.js + Argon2id, roles customer/vendor/admin, vendor onboarding
(apply → pending → admin approve), RBAC server-side, base layouts, /login /register /sell.

### Delivered
- **Auth.js v5** (credentials + Argon2id via hash-wasm), JWT sessions (7 days).
  - `src/lib/auth/config.ts` — edge-safe config (no DB) used by middleware.
  - `src/lib/auth/index.ts` — full instance (Credentials provider, DB lookup + verify).
  - `src/lib/auth/password.ts` — Argon2id (m=19456, t=2, p=1), PHC output.
  - `src/app/api/auth/[...nextauth]/route.ts` — handlers. Types in `src/types/next-auth.d.ts`.
- **RBAC** (`src/lib/auth/permissions.ts`): roles customer/vendor/admin with a
  capability matrix (vendor:apply, product:manage, vendor:approve, platform:read, …),
  `can()`, `homeForRole()`.
- **Session helpers** (`src/lib/auth/session.ts`): `requireUser`, `requireRole`,
  `requirePermission`, and DB-backed `requireActiveVendor` (so a freshly-approved
  vendor gets access without re-login).
- **Middleware** (`src/middleware.ts`): protects `/account /vendor /admin /sell`,
  redirects logged-in users away from auth pages, admin area role-gated, CSP nonce,
  excludes `/api` (Auth.js owns its cookies).
- **Validators** (zod): `register/login/password` + `vendorApply` (+ `slugify`).
- **Server actions**: `registerAction`, `loginAction`, `logoutAction` (auto sign-in
  after register, role-aware redirect); `applyVendorAction` (unique slug, one store
  per user), `approveVendorAction` (activates store + promotes owner to vendor role),
  `suspendVendorAction`. All sensitive actions write to `audit_logs`.
- **Pages / UI**:
  - `(auth)` group: `/login`, `/register` (dark-luxury AuthCard, useActionState forms).
  - `(app)` group with role-aware `AppShell` (sidebar nav, mobile drawer, logout).
  - Customer: `/account/orders` (real orders + sub-order counts), `/account/wishlist`.
  - Vendor apply flow: `/sell` → `/sell/pending` (status). Vendor area: `/vendor`
    dashboard (real product/sub-order/commission/payout stats) + placeholders.
  - Admin: `/admin` (vendor + GMV + commission stats), `/admin/vendors` (approve /
    suspend with live refresh) + placeholders.
- **UI primitives** (dark-luxury): button, input/textarea/select, field, submit-button,
  form-message, badge, card, page-header, auth-card, app-shell.

### Verification evidence
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm lint` | ✅ 0 problems |
| `pnpm test` | ✅ 31/31 passed (money, permissions, validators, password) |
| `pnpm build` | ✅ 18 routes; shared JS **102 kB**; middleware 87.8 kB |
| prod audit | ✅ 0 vulnerabilities |
| contrast gate | ✅ 15 pairs, 0 failing AA |
| parity | ⬆ 15.5 / 100 (6/47 must-haves done) |

**Runtime smoke (real HTTP, production build):**
- unauthenticated: `/` `/login` `/register` = 200; `/admin` `/vendor` `/account/orders`
  `/sell` = 307 → `/login?callbackUrl=…`.
- admin login → `/admin` 200, `/admin/vendors` 200, `/login` 307 (redirect away).
- buyer login → `/account/orders` 200, `/sell` 200, `/admin` 307 (forbidden).
- vendor login → `/vendor` 200, `/admin` 307.
- wrong password → stays `/login`; `/admin` still 307.
- **DB-backed vendor access:** pending vendor `/vendor` = 307 → `/sell/pending`; after
  admin approval (same cookie, no re-login) `/vendor` = **200**.

### Notes / decisions
- **Vendor access is DB-backed, not JWT-role based.** Approving a vendor promotes the
  owner's `users.role` to `vendor`, but the JWT only refreshes on next login. So the
  vendor layout checks the `vendors` row (status = active) rather than the token —
  a newly approved vendor can start selling immediately. Admin area stays JWT-role gated.
- **Middleware stays edge-safe** (no DB import). `/vendor` only requires login at the
  edge; ownership/active-status is enforced in the Node-runtime vendor layout.
- `.env` `AUTH_URL` must match the dev port (3000); a mismatch makes Auth.js redirect to
  the wrong host after login (learned during smoke test).

### Next (M2 — Catalog & Storefront)
Categories, vendor product CRUD, catalog grid + filter + search + sort, product detail
page (gallery, price, reviews, add-to-cart), vendor store page.
