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
