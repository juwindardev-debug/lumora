# Lumora — Roadmap & QA

## Milestone
| Fase | Fokus | Deliverable |
|---|---|---|
| M0 | Fondasi | repo, CI, design tokens (dark luxury), skema DB + migrasi, seed |
| M1 | Auth & Roles | Auth.js+Argon2id, customer/vendor/admin, vendor onboarding + approval, layout |
| M2 | Katalog & Storefront | kategori, produk (vendor CRUD), katalog+filter+search, detail produk, toko vendor |
| M3 | Cart & Checkout | cart multi-vendor, checkout atomik, order + sub-order + komisi + payout |
| M4 | Vendor Dashboard | kelola produk/pesanan, pendapatan & payout |
| M5 | Admin | approve vendor, kategori, pantau order, GMV & komisi |
| M6 | Premium Landing | hero 3D (lazy+fallback), GSAP scroll, Lenis, motion, marquee, featured |
| M7 | Reviews/Wishlist + i18n | review pasca-beli, wishlist, bilingual, dark mode |
| M8 | Hardening & QA | CSP, a11y, E2E Playwright, perf budget, audit |
| M9 | Deploy & Showcase | Netlify+Neon US, smoke, screenshot, case study |

## QA
- Unit: money math (subtotal/komisi/payout), validators, RBAC.
- Integration: produk CRUD, **checkout multi-vendor (sub-order+komisi+payout)**, stok/oversell, vendor scoping.
- E2E: belanja→checkout→order; vendor kelola produk; admin approve; a11y (axe); security headers.
- Performance: LCP landing < 2.5s, shared JS app ringan; 3D lazy.

## DoD
Fitur berfungsi data nyata; komisi/payout benar; RBAC teruji; responsif+a11y AA; test hijau; deploy publik; dokumentasi + screenshot + case study.
