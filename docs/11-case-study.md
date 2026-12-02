# Lumora — Case Study (Portfolio Project #3)

> **Premium multi-vendor marketplace**, built end-to-end by Juwantara Digital Studio.
> Next.js 15 · React 19 · Drizzle · Neon Postgres · Netlify. Dark-luxury design,
> cinematic 3D landing, and a fully transactional marketplace core.

## 1. The brief
Build a **premium multi-vendor marketplace**: independent vendors list products, buyers
shop across vendors in one cart, and a single checkout splits into per-vendor sub-orders
with platform commission and vendor payouts. The brand must feel **quiet-luxury** — a clear
step up from #1 Klinika (calm teal SaaS) and #2 Kasira (indigo retail POS).

## 2. What it does
**Buyer** — cinematic landing, catalog with filter/search/sort, product pages (gallery,
reviews, rating), cross-vendor cart, checkout (address + mock QRIS/card), order tracking,
reviews after delivery, wishlist, dark/light, ID/EN.

**Vendor** — onboarding (apply → admin approval), product CRUD, incoming order lifecycle
(paid → shipped → completed / cancelled with restock), revenue & payout dashboard with charts.

**Admin** — approve/suspend vendors, manage categories, monitor all orders, platform
**GMV & commission** dashboard.

## 3. The marketplace core (the hard part)
A single cart may hold items from several vendors. At checkout, **one transaction**:
1. decrements stock with a **conditional update** (`WHERE stock >= qty`) — any shortfall
   throws and **rolls back** the whole transaction (oversell is impossible),
2. creates the **order** (buyer + shipping snapshot),
3. for each vendor creates a **sub-order** + order items (commission snapshot) + a **payout**
   (`payout = subtotal − commission`, also enforced by a DB CHECK),
4. clears the cart.

Commission is per-item, in basis points (vendor-specific, default 10%), rounded half-up.
This is verified by tests + a runtime harness (see §6).

## 4. Architecture
- **Next.js 15 App Router** (RSC) — server components for reads, server actions for writes.
- **Drizzle ORM + Neon Postgres** — 14 tables, money in integer cents, 18+ CHECK constraints.
- **Auth.js v5 + Argon2id** — JWT sessions; RBAC; **DB-backed vendor access** (a freshly
  approved vendor can sell without re-login).
- **Zod** validation on every mutation; ownership enforced in SQL `WHERE` clauses.
- **next-intl** (cookie-based ID/EN) · **next-themes** (dark default + AA light theme).
- **Premium front-end:** R3F 3D hero (lazy + static fallback), GSAP ScrollTrigger + Lenis,
  Motion reveals, Embla carousels, Radix + Vaul + cmdk, TanStack Table, Recharts.

## 5. Design system — "Dark Luxury"
OKLCH tokens (deep near-black + warm gold accent, violet secondary), Fraunces display +
Inter UI + JetBrains Mono. **Every text/UI pair is WCAG-AA gated in both themes** via a
replica contrast tool (`replica/tools/contrast.py`). Glass-ish surfaces, generous whitespace,
editorial type scale, subtle motion.

## 6. Quality gates & evidence
| Area | Result |
|---|---|
| Unit/integration | **84/84** |
| E2E (Playwright + axe) | **11/11**, 0 serious/critical a11y |
| Typecheck / Lint | 0 / 0 |
| Production audit | **0 vulnerabilities** |
| Contrast (dark + light) | 0 failing AA, both themes |
| Perf budget | shared JS **103 kB** (< 180) |
| Feature parity vs PRD | **~94/100** (must-haves) |

**Marketplace-core proofs (runtime):**
- AC-01: cart with 2 vendors → **2 sub-orders**; commission 10%/12% correct; payout =
  subtotal − commission; stock decremented exactly; cart cleared.
- AC-02: oversell → rejected, **no** stock change / order / cart mutation.
- NFR-04: transaction with an unsatisfiable decrement **rolls back** prior writes.
- AC-03: a vendor **cannot** read/update/delete another vendor's product (blocked in SQL).

## 7. Performance engineering
The 3D hero, GSAP ScrollTrigger and Lenis are **not** in the initial JS — verified against the
built HTML (no heavy chunk in any page's initial `<script>` set). The landing renders a
**static gem fallback** for first paint / no-WebGL / reduced-motion, upgrading to live 3D on
the client. Recharts is lazy-loaded on dashboards. Shared JS stays ~103 kB.

## 8. Lessons applied (from #1 & #2)
- Neon **US East (Ohio)** to colocate with Netlify functions.
- Env vars in Netlify **"Live app"** scope; `SECRETS_SCAN_OMIT_KEYS="AUTH_URL"`; site **Public**.
- `AUTH_URL` must match the deployed URL or login redirects to the wrong host.
- Rate-limit auth endpoints (per-instance best-effort) + strict CSP (nonce + strict-dynamic).

## 9. Status
**LIVE:** https://lumora-g8d7.netlify.app — deployed on Netlify + Neon (US East).
Feature-complete through **M9 (deployed & verified)**. Deployment artifacts: 
(`netlify.toml`, `scripts/seed-remote.ps1`, `scripts/smoke-live.ps1`, `scripts/screenshots.mjs`,
`docs/10-deploy-guide.md`). **Go-live (M9)** requires the owner's Neon/Netlify credentials;
screenshots in `docs/screenshots/` were captured from the production build locally.

## 10. Demo accounts (password `Password123!`)
`admin@lumora.test` · `buyer@lumora.test` · `vendor.atelier@lumora.test`
