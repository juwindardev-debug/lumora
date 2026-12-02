# "Lumora" — Product Brief (Proyek #3 JDS Portfolio)

> **Status:** DRAFT untuk review — belum implementasi.
> **Produk:** **Lumora** — *Premium Multi-Vendor Marketplace* (kurasi produk desain/lifestyle).
> **Pemilik portofolio:** Juwantara Digital Studio (JDS).
> **Karakter:** visual **dark luxury** + **premium interaction** (hero 3D, smooth scroll, motion halus).

---

## 1. Ringkasan
**Lumora** adalah marketplace multi-vendor premium tempat **vendor terkurasi** menjual produk desain/lifestyle (fashion, home & living, aksesoris, seni). Pembeli menjelajah storefront sinematik, menambahkan ke keranjang, checkout (mock), dan melacak pesanan. Vendor punya dashboard untuk mengelola produk, pesanan, dan melihat pendapatan. Admin mengkurasi vendor & memantau platform.

Berbeda dari #1 (SaaS klinik) dan #2 (POS retail): Lumora menonjolkan **storefront premium yang memukau** + **backend marketplace kompleks** (vendor, komisi, payout, multi-penjual dalam satu order).

---

## 2. Masalah
Produk desain/lifestyle berkualitas sulit menemukan pembeli yang menghargai nilai estetika; marketplace generik penuh barang massal, tampilan membosankan, dan pengalaman belanja tidak "premium". **Peluang:** marketplace terkurasi dengan pengalaman visual kelas atas + sistem vendor yang adil (komisi transparan, payout jelas).

---

## 3. Target Pengguna (persona)
| Persona | Peran | Kebutuhan |
|---|---|---|
| **Pembeli** | `customer` | Menjelajah produk premium, keranjang, checkout, lacak pesanan |
| **Vendor** | `vendor` | Kelola produk, pesanan, lihat pendapatan (setelah komisi) |
| **Admin** | `admin` | Kurasi/approve vendor, pantau produk & pesanan, lihat komisi platform |

---

## 4. Model Bisnis (Marketplace)
- **Komisi platform** per transaksi (mis. 10%) dipotong otomatis dari tiap item.
- **Payout vendor** = subtotal item − komisi (+ status payout: pending/paid — mock).
- Satu **order bisa berisi produk dari beberapa vendor** → item dipisah per vendor (sub-order) untuk fulfillment & payout.
- Mata uang IDR (integer cents). Pembayaran **mock** (QRIS/kartu) — tanpa gateway berbayar.

---

## 5. Ruang Lingkup

### Termasuk (MVP fungsional)
1. Auth + RBAC (customer/vendor/admin) + onboarding vendor (apply + approval admin).
2. **Storefront premium**: landing sinematik (hero 3D), katalog dengan filter/kategori/pencarian, halaman produk, vendor store page.
3. **Keranjang** (multi-vendor), checkout (mock payment), **order & sub-order per vendor**, status pesanan.
4. **Vendor dashboard**: CRUD produk, kelola pesanan (update status), lihat **pendapatan & payout** (dengan komisi).
5. **Admin**: approve/suspend vendor, kelola kategori, pantau pesanan & komisi platform.
6. **Review & rating** produk (post-purchase).
7. **Wishlist**.
8. Search + filter (kategori, harga, rating), dark mode.
9. Bilingual ID/EN, responsif, keamanan, testing, deploy gratis.

### Tidak termasuk (out of scope MVP)
- Payment gateway nyata (mock), pengiriman/logistik nyata (mock status), multi-currency, aplikasi mobile native, real-time chat.

---

## 6. Metrik Keberhasilan (demo)
- Storefront & alur beli berfungsi dengan data nyata; order memisah per vendor dengan komisi benar.
- Lighthouse/performance tetap baik meski ada hero 3D (lazy-load, fallback).
- Deploy publik; dokumentasi + demo account + case study + screenshot.

---

## 7. Prinsip Desain (premium)
1. **Craft > banyak library** — motion halus, tipografi tegas, spacing lega, detail mikro.
2. **Dark luxury** — latar gelap, aksen emas/amber + glassmorphism halus, kontras terjaga (AA).
3. **Sinematik namun cepat** — hero 3D *lazy* + fallback statis; animasi `prefers-reduced-motion` aware.
4. **Data nyata** — dashboard/laporan dari transaksi, bukan dekorasi.
5. **Bilingual & aksesibel**.

---

## 8. Referensi Riset (standar, bukan salin)
- **SSENSE / Farfetch / Mr Porter** — storefront fashion premium (layout editorial, tipografi).
- **Etsy / Creative Market** — marketplace multi-vendor (vendor shops, review).
- **Apple / Linear / Vercel** — craft web premium (motion, spacing, dark UI).
- **Awwwards / Godly.website** — inspirasi hero 3D & scroll storytelling (pola, bukan copy).
- **Stripe** — checkout & status pembayaran.
- **Radix/shadcn, WCAG 2.2, Motion/GSAP/Lenis docs, React Three Fiber docs**.

> Semua dipakai sebagai *standar & pola*; identitas visual Lumora **dirancang orisinal**.
