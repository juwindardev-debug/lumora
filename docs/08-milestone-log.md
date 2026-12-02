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

---

## M2 — Catalog & Storefront ✅

**Goal:** categories, vendor product CRUD, catalog grid + filter + search + sort, product
detail (gallery, price, reviews, add-to-cart), vendor store page.

### Delivered
- **Storefront** group `(store)`: public header (search + account + cart) & footer.
  - `/` landing (hero, categories, "Paling Dihargai", "Terbaru").
  - `/shop` catalog: **filter** (category, price range, min rating) + **search** (q)
    + **sort** (newest/price/rating/name) + **pagination**; desktop sidebar + mobile
    bottom-sheet filters.
  - `/product/[slug]`: embla **gallery carousel**, price, stock badge, **tabs**
    (Deskripsi / Ulasan) with rating aggregate + date-fns formatted dates.
  - `/store/[vendorSlug]`: vendor profile + product grid (active vendors only).
- **Global search**: **cmdk** command palette (⌘K/Ctrl+K) with debounced product
  search via `GET /api/products/search`, plus nav shortcuts.
- **Vendor product CRUD**: `/vendor/products` **@tanstack/react-table** (thumb, price,
  stock, status, contextual actions), `/vendor/products/new` + `/[id]/edit` forms using
  **react-hook-form + @hookform/resolvers + zod** (client validation) over server actions
  (server re-validates). Activate/deactivate + delete (confirm dialog).
- **Services**: `catalog.ts` (list with rating aggregate, joins, filter/sort/paginate,
  detail, categories with counts, vendor store, search), `vendor-products.ts` (scoped CRUD).
- **Domain**: `catalog.ts` pure helpers (`parseCatalogParams`, `catalogQuery`, `pageCount`).
- **Validators**: `product.ts` with split client (`productFormSchema`, numbers) and
  server (`productSubmitSchema`, coerces FormData strings) schemas + rupiah→cents.
- **Adopted recommended libs** (now genuinely used): class-variance-authority
  (Button/Badge variants), embla-carousel-react (gallery), cmdk (search),
  @tanstack/react-table (vendor table), react-hook-form + @hookform/resolvers (forms),
  date-fns (dates), @radix-ui/{dialog,tabs,tooltip}, vaul (mobile filter sheet),
  lucide-react, sonner.

### Verification evidence
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm lint` | ✅ 0 problems |
| `pnpm test` | ✅ 50/50 passed (money, permissions, validators, password, catalog, product) |
| `pnpm build` | ✅ 24 routes; shared JS **102 kB** (< 180 kB); max route 164 kB |
| prod audit | ✅ 0 vulnerabilities |
| contrast gate | ✅ 15 pairs, 0 failing AA |
| parity | ⬆ 40.3 / 100 (17/47 must-haves done) |

**Runtime smoke (production build, real HTTP):**
- anon: `/`, `/shop`, `/shop?category=perhiasan`, `/shop?q=kalung&sort=price-asc`,
  `/product/kalung-bulan-emas`, `/store/atelier-senja` = 200.
- `/product/tidak-ada` = 404; `/store/citra-tenun` (pending vendor) = 404 (not active).
- `/api/products/search?q=kalung` → 1 hit.
- vendor `/vendor/products` & `/new` = 200; anon/buyer → 307.

**Ownership scoping (AC-03), verified via `scripts/verify-m2.ts`:**
- Bima creates/reads/updates its own product = OK.
- Atelier cross-read / cross-update / cross-toggle / cross-delete of Bima's product =
  **all BLOCKED** (WHERE vendorId = own). Product intact after cross-vendor attempts.
- Catalog search reflects the new product; cleanup delete OK.

### Notes / decisions
- **Landing moved into the `(store)` group** so it shares the public header/footer
  (replaces the M0 placeholder at the app root).
- Product **variants** (size/color) intentionally deferred; price is live. Landing **3D
  hero** deferred to M6 (performance guardrail: dynamic import + fallback there).
- Two HTTP smoke tests need `AUTH_URL` to match the dev port (3000).

### Next (M3 — Cart & Checkout)
Cross-vendor cart, atomic checkout, order split per vendor into sub-orders, per-item
commission, vendor payout rows, buyer orders + detail, order status.

---

## M3 — Cart & Checkout ✅

**Goal:** cross-vendor cart, atomic checkout, order split per vendor into sub-orders,
per-item commission, vendor payout rows, buyer orders + detail, order status.

### Delivered
- **Schema:** new `cart_items` table (unique per user+product, `quantity > 0` CHECK) —
  migration `0002` (generated) + `0003_cart_constraints`.
- **Cart** (`/cart`): grouped by vendor, qty steppers (clamped to stock), remove,
  per-vendor availability badges, subtotal, guarded "Lanjut ke Checkout". Header shows a
  live cart-count badge. Product page has a working **Add to cart** (login-aware).
- **Checkout** (`/checkout`): shipping form + mock payment (QRIS/card), per-vendor order
  preview with commission, redirects to `/cart` if empty/unavailable. Route kept at
  **148 kB** (server-validated form, no RHF) to stay within the JS budget.
- **Atomic checkout service** (`services/checkout.ts`, `placeOrder`): one transaction —
  conditional stock decrement (`UPDATE ... WHERE stock >= qty`, throws + rolls back on
  any shortfall), insert order → per-vendor sub_order + order_items (commission snapshot)
  + payout, then clear the cart.
- **Services/domain:** `services/cart.ts` (get/group/add/setQty/remove/clear/count),
  `services/orders.ts` (buyer order detail), `domain/checkout.ts` (`planCheckout`,
  `findOversold` — pure, unit-tested).
- **Buyer orders**: list links to `/account/orders/[id]` detail — sub-orders with items,
  commission, payout, shipping, totals.

### Verification evidence
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm lint` | ✅ 0 problems |
| `pnpm test` | ✅ 61/61 (money, permissions, validators, password, catalog, product, checkout, checkout-validator) |
| `pnpm build` | ✅ 27 routes; shared JS **102 kB**; max route 170 kB; **/checkout 148 kB** |
| prod audit | ✅ 0 vulnerabilities |
| contrast gate | ✅ 15 pairs, 0 failing AA |
| parity | ⬆ 64.1 / 100 (must-haves ~28/47) |

**Runtime verification (`scripts/verify-m3.ts`):**
- **AC-01** — cart with Kalung (Atelier, 10%) + Mangkuk×2 (Bima, 12%) →
  **2 sub-orders**; Atelier 485000/48500/436500, Bima 330000/39600/290400;
  payout = subtotal − commission everywhere; 2 payout rows; order total = Σ subtotals;
  stock 14→13 and 40→38 (exact); cart cleared. ✅
- **AC-02** — cart qty 2 but stock forced to 1 → `CheckoutError`; **no stock change,
  no order created, cart preserved**. ✅
- **NFR-04** — transaction with an unsatisfiable conditional decrement throws and
  **rolls back** the earlier decrement (stock restored). ✅

**HTTP smoke:** `/cart` anon 307, buyer empty 200; `/checkout` empty → 307 `/cart`;
`/account/orders` & `/wishlist` 200.

### Notes / decisions
- Checkout form deliberately avoids react-hook-form to keep the route's JS small; the
  same zod schema still validates server-side. RHF stays on the heavier vendor forms.
- `cart_items` references products with `onDelete: cascade` (removing a product drops it
  from carts). Orders snapshot names/prices so history survives product deletion.

### Next (M4 — Vendor Dashboard)
Vendor manages incoming orders (paid→shipped→completed/cancelled), revenue & payout
detail per period (net after commission), with charts (recharts).

---

## M4 — Vendor Dashboard ✅

**Goal:** vendor manages incoming orders (paid→shipped→completed/cancelled), revenue &
payout detail per period (net after commission), with charts (recharts).

### Delivered
- **Order lifecycle** (FR-15): `/vendor/orders` lists the vendor's sub-orders with
  contextual actions; `/vendor/orders/[id]` shows items, shipping, commission, payout.
  Transitions enforced by `canTransition`: paid→{shipped,cancelled}, shipped→completed.
  Cancelling (pre-ship) **restocks** items in the same transaction; completing marks the
  vendor **payout as paid**.
- **Revenue & payout** (FR-16): `/vendor/payouts` — 30-day totals (sales, commission,
  pending/paid payout), a **recharts** area chart (sales vs net payout), and a payout
  ledger table. Dashboard `/vendor` now shows revenue stats + the same chart.
- **Services/domain:** `services/vendor-orders.ts` (scoped list/detail/status-update,
  revenue rows, payouts), `domain/vendor-orders.ts` (`canTransition`, `shouldRestock`,
  `aggregateDailyRevenue` — pure, unit-tested).
- **recharts adopted** (deferred from M2) — and **lazy-loaded** via `next/dynamic`
  (`ssr:false`) so it does not bloat the initial vendor-page bundle.

### Verification evidence
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm lint` | ✅ 0 problems |
| `pnpm test` | ✅ 69/69 (adds vendor-orders: transitions + revenue aggregation) |
| `pnpm build` | ✅ 28 routes; shared JS 103 kB; **/vendor 108 kB, /vendor/payouts 104 kB** after lazy chart |
| prod audit | ✅ 0 vulnerabilities |
| contrast gate | ✅ 15 pairs, 0 failing AA |
| parity | ⬆ 69.3 / 100 |

**Runtime verification (`scripts/verify-m4.ts`):**
- lifecycle: new sub-order `paid` → ship → `shipped` → complete → `completed`;
  payout flips to `paid` on completion. ✅
- ownership: another vendor **cannot** update the sub-order (`StatusError`). ✅
- cancel restock: stock 38→40 (+2) on cancel. ✅
- revenue: 30-point series; non-cancelled orders counted; payout total = gross − commission. ✅

**HTTP smoke:** `/vendor`, `/vendor/orders`, `/vendor/payouts` = 200 for vendor; anon & buyer = 307.

### Notes / decisions
- **Performance guardrail:** recharts pulled `/vendor` to 234 kB initially; lazy-loading
  the chart via `next/dynamic` cut it to **108 kB** (and `/vendor/payouts` to 104 kB) —
  all routes now < 180 kB.
- Revenue excludes cancelled sub-orders; only in-window rows are aggregated so totals
  always equal the chart's series sum.

### Next (M5 — Admin)
Approve/suspend vendors (already seeded in M1), manage categories, monitor all orders,
platform GMV & commission dashboard.

---

## M5 — Admin ✅

**Goal:** approve/suspend vendors (M1), manage categories, monitor all orders, platform
GMV & commission dashboard.

### Delivered
- **Platform dashboard** `/admin`: GMV, commission, vendor payouts, order count, active/
  pending vendor counts, a **recharts** GMV-vs-commission chart (30d, lazy-loaded), and a
  **Top vendor** leaderboard (by GMV). Reuses the pure `aggregateDailyRevenue` for the series.
- **Order monitoring** `/admin/orders`: all orders across vendors (buyer, date, sub-order
  count, total, status) with total value.
- **Category management** `/admin/categories`: full CRUD via **Dialog** forms (add / rename
  / delete confirm); deleting a category leaves its products intact (`categoryId` set null).
- **Vendor management** `/admin/vendors` (from M1): approve/suspend + list — unchanged.
- **Services:** `services/admin.ts` (platformStats, platformRevenueRows, topVendors,
  listAllOrders — cancelled sub-orders excluded from money), `services/categories.ts`
  (list w/ counts, unique slug, create/rename/delete).
- **recharts** reused via `components/admin/platform-chart` (+ lazy wrapper).

### Verification evidence
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm lint` | ✅ 0 problems |
| `pnpm test` | ✅ 72/72 (adds category-validator) |
| `pnpm build` | ✅ 28 routes; shared 103 kB; admin routes ≤ 137 kB (chart lazy) |
| prod audit | ✅ 0 vulnerabilities |
| contrast gate | ✅ 15 pairs, 0 failing AA |
| parity | ⬆ 75.5 / 100 |

**Runtime verification (`scripts/verify-m5.ts`):**
- platformStats GMV/commission/orders match direct SQL; vendor counts (3/2/1). ✅
- listAllOrders rows carry sub-order counts. ✅
- topVendors ordered by GMV desc (Bima 1.05jt, Atelier 485rb, Citra 0). ✅
- category create→count 1→rename→delete; **product.categoryId becomes null** after delete. ✅

**HTTP smoke:** `/admin`, `/admin/orders`, `/admin/categories`, `/admin/vendors` = 200 for
admin; anon & vendor = 307.

### Notes / decisions
- Money aggregates across the platform exclude `cancelled` sub-orders (consistent with M4).
- Category delete relies on the schema's `ON DELETE set null` so products are never orphaned
  by a hard FK failure.
- Fixed a subtle `useActionState` binding pitfall: edit-category form is a separate component
  mounted with a `key`, so its bound action is always the correct one.

### Next (M6 — Premium Landing)
Cinematic landing: lazy 3D hero (R3F + fallback), GSAP ScrollTrigger, Lenis, Motion,
marquee, featured grid. Performance guardrail: 3D/GSAP/Lenis only via dynamic import on the
landing; app pages must not load them.

---

## M6 — Premium Landing ✅

**Goal:** cinematic landing — lazy 3D hero (R3F + fallback), GSAP ScrollTrigger, Lenis,
Motion, marquee, featured grid. Guardrail: 3D/GSAP/Lenis only via dynamic import on the
landing; app pages must not load them.

### Delivered
- **3D hero** (`components/landing/hero-3d.tsx` + `hero-scene.tsx`): an icosahedron gold
  "gem" that floats and parallax-tracks the pointer (R3F + drei `Float`). Loaded with
  `next/dynamic({ ssr:false })`; **static gem fallback** renders on SSR/first paint, when
  WebGL is unavailable, under `prefers-reduced-motion`, or if the scene throws
  (`HeroErrorBoundary`). No external HDR/CDN — explicit lights only (robust offline).
- **ScrollFX** (`components/landing/scroll-fx.tsx`): **GSAP ScrollTrigger** reveals
  (`data-reveal`) + parallax (`data-parallax`) + **Lenis** smooth scroll driven by the GSAP
  ticker. `gsap`/`ScrollTrigger`/`lenis` are imported **inside the effect** (dynamic) and
  skipped entirely under reduced motion; full cleanup on unmount.
- **Motion reveals** (`reveal.tsx`): `motion/react` `whileInView` with `useReducedMotion`.
- **Marquee** (`marquee.tsx`): CSS-only infinite loop (cheap; auto-stopped by the global
  reduced-motion rule).
- **Landing redesign**: split hero (headline + CTA + 3D), marquee, category chips, "Paling
  Dihargai" (reveal), **Vendor Unggulan** (new `listFeaturedVendors`), "Terbaru", and a
  testimonial/CTA band. New `@keyframes lumora-marquee` in `globals.css`.
- **Deps added:** `three`, `@react-three/fiber` (9.x, React 19), `@react-three/drei`,
  `gsap`, `lenis`, `motion`, `@types/three` (dev). **prod audit: 0 vulnerabilities.**

### Verification evidence
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm lint` | ✅ 0 problems |
| `pnpm test` | ✅ 75/75 (adds motion-policy) |
| `pnpm build` | ✅ 28 routes; landing `/` 196 kB; app pages 103–171 kB |
| prod audit | ✅ 0 vulnerabilities (incl. three/fiber/drei/gsap/lenis/motion) |
| contrast gate | ✅ 15 pairs, 0 failing AA |
| parity | ⬆ 81.7 / 100 (37/47 must-haves) |

**Performance guardrail — verified against the built output:**
- Detected the heavy chunk files (three ≈ 384 kB, gsap ≈ 42–51 kB, lenis ≈ 22 kB).
- Fetched real HTML for `/`, `/shop`, `/product/[slug]`, `/login` → **none** of those heavy
  chunks appear in the initial `<script>` set (`heavyChunksInInitial = NONE` for all).
  The 3D/GSAP/Lenis code is fetched lazily after mount; app pages never load it.
- `/` renders hero headline, marquee, vendor section, "Paling Dihargai" and the **static
  gem fallback** in SSR (good first paint / LCP), upgrading to 3D on the client.

### Notes / decisions
- Removed drei `<Environment preset>` — it fetches an external HDR from a CDN at runtime
  (fragile offline / extra network). Explicit lights give the same look, fully self-hosted.
- `motion` is in the landing's initial bundle (used by `Reveal`), but its token marker
  didn't surface in the scan; three/gsap/lenis are all deferred. If needed later, `Reveal`
  can be lazy too — but the landing bundle (196 kB) is acceptable and app pages are unaffected.
- Reduced motion + no-WebGL both degrade gracefully to the static hero; scroll effects are
  skipped (never forced on users).

### Next (M7 — Reviews/Wishlist + i18n)
Review after completed order, wishlist, bilingual ID/EN (next-intl), dark/light (next-themes).

---

## M7 — Reviews / Wishlist + i18n + Theme ✅

**Goal:** review after a completed order, wishlist, bilingual ID/EN (next-intl),
dark/light (next-themes).

### Delivered
- **Reviews**: buyers can review a product only from a **completed** sub-order and only
  once. `services/reviews.ts` (listReviewable, hasCompletedOrder, hasReviewed, createReview,
  productRating). Review dialog on the order detail page (star picker + textarea); reviews
  render on the product page (rating aggregate already shown via `RatingStars`).
- **Wishlist**: `services/wishlist.ts` (toggle/remove/list/isWishlisted) + heart button on
  the product page + remove on `/account/wishlist` (thumb, price, link).
- **Dark/light (next-themes)**: `ThemeProvider` (attribute="class", **default dark**),
  `ThemeToggle` in the header. Light theme = warm-ivory palette via `.light` overrides in
  `globals.css`; **AA-verified** (`replica/design/tokens-light.json`). Gate + CI now check
  **both** themes.
- **i18n (next-intl, cookie-based, no URL routing)**: `src/i18n/request.ts` (locale from
  `locale` cookie, default `id`), `next.config.ts` wrapped with the plugin, root layout
  provides `NextIntlClientProvider`. Message catalogs `src/i18n/messages/{id,en}.json`.
  **Language switcher** (`LocaleSwitcher`, sets cookie + refresh). `<html lang>` follows the
  active locale.
- **Translated customer surfaces** (ID + EN): store header/footer, home, shop + filters,
  product, cart, checkout, login/register, account orders (list + detail), review dialog,
  wishlist, and app-shell nav labels.

### Verification evidence
| Check | Result |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm lint` | ✅ 0 problems |
| `pnpm test` | ✅ 80/80 (adds review-validator) |
| `pnpm build` | ✅ 28 routes (all dynamic — cookie i18n); shared 103 kB |
| prod audit | ✅ 0 vulnerabilities |
| contrast gate | ✅ dark **and** light: 15 pairs, 0 failing AA each |
| parity | ⬆ 89.7 / 100 |

**Runtime verification (`scripts/verify-m7.ts`):**
- 3 reviewable products from completed orders; create review works; rating count 0→1;
  duplicate review blocked; reviewed product leaves the reviewable list; ineligible product
  blocked. ✅
- Wishlist toggle on→off reflected in `isWishlisted`. ✅

**i18n smoke (real HTTP):**
- default `/` → `<html lang="id">`, "Paling Dihargai" present.
- with `locale=en` cookie → `<html lang="en">`, "Most Loved" + "Explore Catalog" present.
- `/login` renders; `/account/wishlist`, `/account/orders`, `/account/orders/[id]` = 200.

### Notes / decisions
- **Cookie-based i18n** (no `[locale]` URL segment) keeps existing routes/tests stable and
  avoids a large restructure; the switcher sets a 1-year cookie and refreshes.
- Admin/vendor dashboards stay Indonesian for now (internal ops surfaces); the i18n infra is
  in place to extend them later. Recorded as a partial on the "all UI text ID/EN" item.
- Light palette deepened the gold accent (L 0.52) so gold-on-ivory still passes AA.

### Next (M8 — Hardening & QA)
CSP/a11y sweep, E2E (Playwright + axe), perf budget checks, security review, audit.

---

## M8 — Hardening & QA ✅

**Goal:** CSP/a11y sweep, E2E (Playwright + axe), perf budget checks, security review, audit.

### Delivered
- **E2E suite** (`tests/e2e`, Playwright): storefront (public pages + catalog/product),
  **purchase flow** (add 2 products from 2 vendors → checkout → order detail), **vendor**
  ship action, **admin** dashboards, protected-route redirect, plus **axe accessibility**
  scans (wcag2a/aa) on `/`, `/shop`, `/login`, `/register`, vendor dashboard.
- **Rate limiting** (`src/lib/rate-limit.ts`, pure `decide()` + stateful `rateLimit()`):
  applied to login (8/10min) and register (5/10min) per email — best-effort, per-instance.
- **CSP hardened**: added `media-src`, `worker-src`, `manifest-src`, `frame-src 'none'`
  on top of nonce + strict-dynamic. Security headers verified on a production build.
- **Perf-budget guardrail** (`scripts/check-perf-budget.mjs`): builds and fails if shared JS
  > 180 kB or any route First-Load > 230 kB; wired into CI (replaces the plain build step).
- **QA/security doc**: `docs/09-qa-security.md` (tests, a11y, security, performance,
  known limitations).

### Verification evidence
| Check | Result |
|---|---|
| `pnpm test` | ✅ 84/84 (adds rate-limit) |
| `pnpm test:e2e` | ✅ **11/11** (incl. axe a11y, 0 serious/critical) |
| `pnpm typecheck` / `pnpm lint` | ✅ 0 / 0 |
| perf budget | ✅ shared 103 kB (<180), max route 210 kB (<230) |
| prod audit | ✅ 0 vulnerabilities |
| contrast gate | ✅ dark + light, 0 failing AA |
| security headers | ✅ CSP(nonce)+nosniff+DENY+Referrer+Permissions+HSTS verified |
| parity | ⬆ 93.8 / 100 |

### Notes / decisions
- Perf budget reflects the spec ("app **shared** JS < ~180 kB"); shared is 103 kB. A looser
  per-route ceiling (230 kB) still catches regressions like leaking three/gsap into a page.
- Rate limiting is per-instance (serverless); documented as a known limitation.
- E2E runs against a freshly seeded DB with the production server; login via the real
  credentials form (exercises Argon2id end-to-end).

### Next (M9 — Deploy & Showcase)
Neon (US East) + Netlify, env vars in "Live app", seed via pg_dump/restore, public site,
smoke tests, screenshots, case study.

---

## M9 — Deploy & Showcase ✅ (LIVE)

**Goal:** Neon (US East) + Netlify, env in "Live app", seed via pg_dump/restore, public site,
smoke tests, screenshots, case study.

### Done (no credentials required)
- **Deploy guide** `docs/10-deploy-guide.md` — Neon (US-East) → seed-remote → Netlify env
  ("Live app" scope) → Public → smoke → perf → screenshots, with the known-issues checklist.
- **Case study** `docs/11-case-study.md` — full write-up (brief, features, marketplace core,
  architecture, design system, quality evidence, performance, lessons).
- **Deployment scripts:**
  - `scripts/seed-remote.ps1` — migrate + seed a remote (Neon) DB.
  - `scripts/smoke-live.ps1` — live smoke (public pages, headers, search API, buyer/vendor/
    admin logins).
  - `scripts/screenshots.mjs` — captures 14 showcase screens (dark + light) from a running build.
- **Showcase screenshots** `docs/screenshots/` — 14 PNGs captured from the **production build**
  (seeded DB): landing (3D hero + all sections), shop, product, vendor store, cart, checkout,
  orders, vendor dashboard (recharts), vendor orders/products, admin dashboard/vendors/
  categories, and a light-theme landing.
- **Repo prepared:** branch renamed to `main`, `origin` set to
  `https://github.com/juwindardev-debug/lumora.git`.

### Pending (needs owner credentials)
Live deploy requires the owner's Neon + Netlify accounts (no CLI/token on this machine, and
`netlify status` shows "not logged in"). **Chosen path: owner deploys manually, guided by
JDS (see docs/10-deploy-guide.md).** Once the live URL is provided, JDS runs
`scripts/smoke-live.ps1`, measures LCP/TTFB, re-captures screenshots, and records the URL here.

### Verification evidence (local, production build)
| Check | Result |
|---|---|
| build (prod) | ✅ 27 routes; shared JS 103 kB |
| screenshots | ✅ 14 PNGs (landing 3D + sections, dashboards with charts, light theme) |
| E2E/unit/gates/audit | ✅ (from M8: 84 unit, 11 E2E, dual-theme AA, 0 vuln) |

### Next
Provide Neon + Netlify access (or a Netlify auth token + Neon DATABASE_URL) to complete the
live deploy, then run the smoke script and record the final URL + LCP in this log.

---

## M9 — Deploy & Showcase ✅ (LIVE)

**Live URL:** https://lumora-g8d7.netlify.app
**Repo:** https://github.com/juwindardev-debug/lumora (branch `main`)
**DB:** Neon Postgres — `ep-wispy-sky-belf9fhw-pooler.c-9.us-east-2.aws.neon.tech` (US East / Ohio)

### Deploy outcome
- **GitHub** repo created & pushed (`main`).
- **Neon** (Ohio) migrated + seeded via `scripts/seed-remote.ps1` (5 users, 3 vendors, 13
  products, 2 orders). `channel_binding=require` verified compatible with `postgres-js`.
- **Netlify** auto-detected Next.js; env set in **"Live app"** scope
  (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL=https://lumora-g8d7.netlify.app`,
  `PLATFORM_COMMISSION_BPS=1000`). Site set **Public**.
- **Build fix:** Netlify Secrets Scanning flagged `PLATFORM_COMMISSION_BPS=1000` as a
  "secret" (false positive — `1000` is a plain config number appearing across code/docs).
  Added it to `SECRETS_SCAN_OMIT_KEYS` (only `DATABASE_URL` + `AUTH_SECRET` remain real
  secrets). Rebuild → **Published**.

### Live verification (against the deployed URL)
| Check | Result |
|---|---|
| `scripts/smoke-live.ps1` | ✅ **SMOKE PASSED** — `/`,`/shop`,`/login` 200; `/admin` anon 307; CSP + X-Frame-Options present; search API ≥1; buyer/vendor/admin logins 200 |
| **Live purchase** (`scripts/live-purchase.mjs`) | ✅ order created on deployed site (Netlify → Neon write path works) |
| **Landing LCP** | ✅ **≈ 888 ms** (target < 2.5 s) |
| **TTFB** | ✅ landing ≈ 460–690 ms; `/shop` ≈ 460 ms; `/vendor` ≈ 465 ms (US-East colocation) |
| Screenshots | ✅ 14 PNGs re-captured **from the live URL** (`docs/screenshots/`) |
| Data reset | ✅ reseeded to clean demo state (2 orders) after the live purchase test |

### Demo accounts (password `Password123!`)
`admin@lumora.test` · `buyer@lumora.test` · `vendor.atelier@lumora.test`

### Post-deploy notes
- If `AUTH_URL` ≠ actual site URL, login redirects to the wrong host — keep it in sync.
- Secrets scan: keep `SECRETS_SCAN_OMIT_KEYS="AUTH_URL,PLATFORM_COMMISSION_BPS"`.
- Site must stay **Public** for visitors.

**Lumora is live.** 🎉

---

## Post-M9 — Portfolio polish ✅

- **README + LICENSE** (repo root) — portfolio-grade README (live URL, demo accounts, features,
  marketplace core, quality-gates table, screenshots, local setup) + MIT license.
- **i18n extended to dashboards** — vendor & admin surfaces now ID/EN (message namespaces
  `vendorApp`, `adminApp`; all vendor/admin pages + tables + dialogs + forms). Verified on the
  **live site**: with `locale=en`, `/vendor` shows "Net revenue", `/admin` shows "Top vendors".
  Feature parity: **95.9 / 100**.
- **Responsive + light-theme screenshots** — added mobile (landing/shop/product) and light-theme
  (shop, vendor dashboard, admin dashboard) captures to `docs/screenshots/` and the README.
- **Organization profile README** — prepared at
  `C:\Users\nandito\AppData\Local\Temp\kryptoncode\gh-profile` (branch `main`, 1 commit,
  remote set). **Pending:** owner must create the GitHub repo `juwindardev-debug/juwindardev-debug`,
  then it can be pushed to render on the GitHub profile page.

