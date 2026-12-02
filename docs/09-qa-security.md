# Lumora — QA, Accessibility & Security (M8)

Summary of the hardening pass. Everything below is reproducible locally and in CI.

## Automated tests

| Suite | Command | Result |
|---|---|---|
| Unit + integration | `pnpm test` | **84/84** (money, permissions, validators, password, catalog, product, checkout, checkout-validator, category, review, rate-limit, vendor-orders, motion-policy) |
| E2E (Playwright) | `pnpm test:e2e` | **11/11** (storefront, purchase, vendor, admin, a11y) |
| Type check | `pnpm typecheck` | 0 errors |
| Lint | `pnpm lint` | 0 problems |
| Prod audit | `pnpm audit --prod` | 0 vulnerabilities |
| Perf budget | `node scripts/check-perf-budget.mjs` | shared 103 kB < 180; max route 210 kB < 230 |

## Accessibility (WCAG 2.2 AA)

- **Contrast gate (replica tool):** every text/UI token pair is checked for **both**
  themes — dark (`replica/design/tokens.json`) and light (`tokens-light.json`).
  Both: 15 pairs, **0 failing AA**. Enforced in CI as a hard gate.
- **axe (Playwright):** `@axe-core/playwright` runs on `/`, `/shop`, `/login`,
  `/register`, and the vendor dashboard with tags `wcag2a`/`wcag2aa`. Zero
  **serious/critical** violations.
- **Reduced motion:** the 3D hero, GSAP scroll effects and `motion` reveals all check
  `prefers-reduced-motion` and degrade to static content. Global CSS also neutralises
  animation/transition durations under reduced motion.
- **Semantics & keyboard:** skip-friendly headings, labelled form fields, `aria-pressed`
  on toggles (wishlist/theme/locale), `role="radiogroup"` for the star rating, focus-visible
  gold outline, `aria-current` on active nav.

## Security

- **CSP (nonce + strict-dynamic)** set in middleware for all pages; dev adds
  `unsafe-eval` + `ws:` for HMR. Production policy:
  `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'; style-src 'self'
  'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src
  'self'; media-src 'self'; worker-src 'self' blob:; manifest-src 'self'; object-src
  'none'; frame-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
  upgrade-insecure-requests`.
- **Headers** (next.config): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` locked down,
  `X-DNS-Prefetch-Control: off`, HSTS in production.
- **Auth:** Argon2id (OWASP params), JWT sessions, server-side RBAC (`requireRole`),
  DB-backed vendor ownership scoping (verified), auth pages redirect logged-in users.
- **Rate limiting:** best-effort per-instance sliding window on login (8/10min) and
  register (5/10min) keyed by email — blunts credential-stuffing bursts.
- **Validation:** every mutation validates with Zod server-side; ownership enforced in SQL
  `WHERE` clauses (products, sub-orders, payouts).
- **Audit log:** sensitive actions (register, vendor apply/approve/suspend, product CRUD,
  category CRUD, order placed, sub-order status, review) write to `audit_logs`.
- **Data integrity:** DB CHECK constraints (stock ≥ 0, payout = subtotal − commission,
  commission ≤ line total, rating 1–5) + atomic checkout with conditional stock decrement
  and rollback (oversell impossible).

## Performance

- **Shared JS 103 kB** (budget < 180 kB). Route First-Load JS is surfaced and gated
  (≤ 230 kB) to catch gross regressions.
- **Landing:** 3D (three/fiber/drei), GSAP ScrollTrigger and Lenis are **not** in the
  initial JS — fetched lazily after mount; verified against the built HTML (no heavy chunk
  in any page's initial `<script>` set). Static gem fallback for first paint / no-WebGL /
  reduced-motion.
- **recharts** is lazy-loaded on vendor/admin dashboards so it never bloats those routes.

## Known limitations (documented, not blockers)

- Rate limiting is per-instance (serverless); a shared store (e.g. Redis) would make it
  global. Acceptable for a portfolio deployment.
- Admin/vendor dashboards remain Indonesian; the i18n infra can extend them.
- Landing LCP is guarded by architecture (lazy 3D + fallback); final field measurement
  happens at deploy (M9).
