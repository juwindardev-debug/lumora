# Lumora — Architecture & Premium Tech Stack

> DRAFT untuk review.

## 1. Prinsip
- **Modular monolith** Next.js (efisien, gratis, maintainable).
- **Premium tapi cepat** — animasi/3D **lazy-loaded** + fallback; `prefers-reduced-motion`; kode-splitting ketat.
- **Integritas transaksi** — checkout atomik (stok + order + sub-order + komisi konsisten).
- **Type-safe end-to-end** (TypeScript, Zod, Drizzle).

## 2. Premium Tech Stack (dikurasi — tiap lib punya tujuan)
### Frontend & UI
| Kebutuhan | Pilihan | Alasan |
|---|---|---|
| Framework | **Next.js 15 + React 19 + TypeScript** | SSR/RSC, cepat, SEO storefront |
| Styling | **Tailwind v4 + design tokens (dark luxury)** | Konsistensi, kontrol penuh |
| Komponen | **shadcn/ui (Radix) + class-variance-authority** | Aksesibel, komposabel |
| Animasi UI | **Motion (motion/react)** | Micro-interaction halus |
| Scroll storytelling | **GSAP + ScrollTrigger** | Animasi scroll premium |
| Smooth scroll | **Lenis** | Rasa premium saat scroll |
| Hero 3D | **Three.js + @react-three/fiber + @react-three/drei** | Hero sinematik (lazy + fallback) |
| Komponen premium | **Aceternity UI / React Bits** (copy-in) | Efek premium siap pakai (bukan dep berat) |
| Command palette | **cmdk** | Cari cepat (⌘K) |
| Drawer/sheet | **vaul** | Cart/menu mobile premium |
| Carousel | **embla-carousel-react** | Galeri produk halus |
| Charts | **Recharts** | Grafik dashboard |
| Tabel | **@tanstack/react-table** | Tabel data (admin/vendor) |
| Form | **react-hook-form + zod** | Form kompleks tervalidasi |
| Tanggal/uang | **date-fns** + `Intl` | Format ID/EN |
| Ikon/Toast/Theme | **lucide-react · sonner · next-themes** | Ikon, notifikasi, dark mode |
| i18n | **next-intl** | Bilingual ID/EN |

> **Guardrail performa:** GSAP/Three/R3F **hanya** di-import di komponen client yang di-`dynamic(() => import(...), { ssr:false })` pada landing; halaman toko/app tidak memuatnya. Target shared JS app tetap ringan.

### Backend
- **Next.js Route Handlers + Server Actions**, **Auth.js v5 + Argon2id**, **RBAC custom**, **Zod**, **Drizzle**, transaksi DB untuk checkout.
- **Rate limiting** (in-memory demo → Upstash prod).

### Database & Infra
- **PostgreSQL (Neon US East)** — colocate dgn Netlify (pelajaran #1/#2). **Drizzle ORM**. Uang = integer cents.
- **Netlify** (host) + **Neon** (DB), gratis.

### Supporting
pnpm · Vitest · Playwright + axe · ESLint/Prettier · GitHub Actions.

## 3. Arsitektur Tinggi
```
Browser → Next.js (RSC + Route Handlers) di Netlify
  ├─ Auth.js (session: userId, role, vendorId?)
  ├─ RBAC + vendor scoping
  ├─ Storefront (SSG/ISR untuk katalog publik + client islands: hero 3D, cart)
  ├─ Checkout atomik (transaction: stock↓, order, sub-orders, komisi, payout)
  └─ Drizzle → PostgreSQL (Neon US)
```

## 4. RBAC
Role: `customer`, `vendor`, `admin`. Vendor hanya akses produk/pesanan miliknya. Admin kelola vendor/kategori/pantau.

## 5. Integritas Checkout (inti)
Satu transaksi: validasi stok tiap item (conditional `UPDATE ... WHERE quantity >= qty`), buat `orders` (induk) + `order_items` + **`sub_orders` per vendor**, hitung **komisi** per item, catat **`payouts`** (pending) per vendor. Rollback bila stok kurang.

## 6. Performa Premium (penting)
- Landing: hero 3D di-`dynamic import` (ssr:false), dengan **fallback statis** (gambar/CSS) saat loading/reduced-motion/low-end.
- Animasi scroll (GSAP) di-scope ke landing; tidak di app.
- Katalog: render server + pagination; gambar via URL (bisa `next/image`).
- Bundle budget: app (shop/vendor/admin) < ~180 kB shared.

## 7. ADR ringkas
- ADR-001 Modular monolith Next.js.
- ADR-002 Premium libs **dikurasi & lazy** (bukan semua di bundle).
- ADR-003 Checkout atomik + sub-order per vendor + komisi.
- ADR-004 Neon US colocate.
- ADR-005 Money integer cents; harga & komisi di-snapshot di order item.
