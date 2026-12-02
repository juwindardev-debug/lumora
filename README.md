# Lumora — Premium Multi-Vendor Marketplace

A production-grade, **quiet-luxury multi-vendor marketplace**: independent sellers list
products, buyers shop across vendors in one cart, and a single checkout splits into
per-vendor sub-orders with platform commission and vendor payouts — wrapped in a cinematic,
dark-luxury experience.

**🔗 Live:** https://lumora-g8d7.netlify.app · **Stack:** Next.js 15 · React 19 · Drizzle · Neon · Netlify

![Lumora landing](docs/screenshots/01-landing.png)

> JDS Portfolio Project #3 — after **Klinika** (SaaS clinic) and **Kasira** (POS & inventory).

---

## Demo accounts
All seeded users share the password **`Password123!`**

| Role | Email |
|---|---|
| Admin | `admin@lumora.test` |
| Buyer | `buyer@lumora.test` |
| Vendor | `vendor.atelier@lumora.test` |

---

## Features

**Buyer** — cinematic 3D landing · catalog with filter/search/sort · product pages (gallery,
reviews, ratings) · cross-vendor cart · checkout (address + mock QRIS/card) · order tracking ·
reviews after delivery · wishlist · dark/light theme · Indonesian/English.

**Vendor** — onboarding (apply → admin approval) · product CRUD · incoming order lifecycle
(paid → shipped → completed / cancelled with restock) · revenue & payout dashboard with charts.

**Admin** — approve/suspend vendors · manage categories · monitor all orders · platform
**GMV & commission** dashboard.

---

## The marketplace core (the hard part)

A single cart may hold items from several vendors. At checkout, **one database transaction**:

1. decrements stock with a **conditional update** (`WHERE stock >= qty`) — any shortfall
   throws and **rolls back** the whole transaction (oversell is impossible),
2. creates the **order** (buyer + shipping snapshot),
3. for each vendor creates a **sub-order** + order items (commission snapshot) + a **payout**
   (`payout = subtotal − commission`, also enforced by a DB `CHECK`),
4. clears the cart.

Commission is per-item in basis points (vendor-specific, default 10%), rounded half-up.

---

## Architecture

- **Next.js 15 App Router** — server components for reads, **server actions** for writes.
- **Drizzle ORM + Neon Postgres** — 14 tables, money as integer cents, 18+ `CHECK` constraints.
- **Auth.js v5 + Argon2id** — JWT sessions, RBAC, and **DB-backed vendor access** (a freshly
  approved vendor can sell without re-login).
- **Zod** validation on every mutation; ownership enforced in SQL `WHERE` clauses; audit log.
- **next-intl** (cookie-based ID/EN) · **next-themes** (dark default + AA light theme).
- **Premium front-end** — React Three Fiber 3D hero (lazy + static fallback), GSAP
  ScrollTrigger + Lenis, Motion reveals, Embla, Radix/Vaul/cmdk, TanStack Table, Recharts.

---

## Quality gates

| Area | Result |
|---|---|
| Unit / integration tests | **84 / 84** |
| E2E (Playwright + axe a11y) | **11 / 11**, 0 serious/critical |
| Type check · Lint | 0 errors · 0 problems |
| Production dependency audit | **0 vulnerabilities** |
| Contrast (WCAG AA, dark **+** light) | 0 failing pairs |
| Shared JS budget | **103 kB** (< 180 kB) |
| Feature parity vs PRD | **~95 / 100** |
| Landing LCP (live) | **≈ 0.9 s** (< 2.5 s) · TTFB ≈ 0.5 s |

The 3D hero, GSAP and Lenis are **not** in the initial JS (verified against the built HTML);
the landing renders a static gem fallback for first paint / no-WebGL / reduced-motion.

---

## Screenshots

| | |
|---|---|
| ![Shop](docs/screenshots/02-shop.png) | ![Product](docs/screenshots/03-product.png) |
| ![Vendor dashboard](docs/screenshots/08-vendor-dashboard.png) | ![Admin dashboard](docs/screenshots/11-admin-dashboard.png) |

More in [`docs/screenshots/`](docs/screenshots/).

**Responsive (mobile):**

| | | |
|---|---|---|
| ![Mobile landing](docs/screenshots/15-mobile-landing.png) | ![Mobile shop](docs/screenshots/16-mobile-shop.png) | ![Mobile product](docs/screenshots/17-mobile-product.png) |

**Light theme:**

| | | |
|---|---|---|
| ![Shop light](docs/screenshots/18-shop-light.png) | ![Vendor light](docs/screenshots/19-vendor-dashboard-light.png) | ![Admin light](docs/screenshots/20-admin-dashboard-light.png) |

---

## Getting started (local)

```bash
pnpm install
cp .env.example .env          # set DATABASE_URL, AUTH_SECRET, AUTH_URL
pnpm db:migrate               # apply schema
pnpm db:seed                  # seed demo data (password: Password123!)
pnpm dev                      # http://localhost:3000
```

Quality:
```bash
pnpm typecheck && pnpm lint && pnpm test     # unit + integration
pnpm test:e2e                                # Playwright E2E (needs a running server + seeded DB)
pnpm gates                                   # contrast (dark+light) + feature parity
node scripts/check-perf-budget.mjs           # build + JS budget
```

---

## Documentation
- [Product brief](docs/00-product-brief.md) · [PRD](docs/01-prd.md) · [Architecture](docs/02-architecture.md)
- [Database design](docs/03-database-design.md) · [Design system](docs/04-design-system.md)
- [Roadmap & QA](docs/06-roadmap-qa.md) · [Milestone log](docs/08-milestone-log.md)
- [QA & security](docs/09-qa-security.md) · [Deploy guide](docs/10-deploy-guide.md) · [Case study](docs/11-case-study.md)

---

## License
MIT © Juwantara Digital Studio — see [LICENSE](LICENSE).
