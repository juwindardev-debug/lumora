# Lumora — PRD (Proyek #3)

> DRAFT untuk review.

## 1. Functional Requirements (M=Must, S=Should, C=Could)

### 1.1 Auth & Roles
- FR-01 (M) Register/login (Argon2id, sesi aman). Roles: customer, vendor, admin.
- FR-02 (M) **Vendor onboarding**: user apply jadi vendor (nama toko, deskripsi) → status `pending` → **admin approve** → `active`.
- FR-03 (M) RBAC server-side; vendor hanya kelola produk/pesanan miliknya.

### 1.2 Storefront (premium)
- FR-04 (M) Landing sinematik: **hero 3D** (lazy, fallback), featured products, kategori, vendor unggulan, CTA.
- FR-05 (M) Katalog: grid produk, **filter** (kategori, harga, rating), **search**, sort.
- FR-06 (M) Halaman produk: galeri, harga, varian/opsi sederhana (ukuran/warna opsional), review & rating, tombol add-to-cart.
- FR-07 (M) Halaman toko vendor: profil, produk vendor.
- FR-08 (S) Wishlist.

### 1.3 Cart & Checkout
- FR-09 (M) Keranjang (lintas vendor), ubah qty, hapus.
- FR-10 (M) Checkout: alamat, pilih metode bayar (QRIS/kartu **mock**), konfirmasi.
- FR-11 (M) **Order dibuat + dipisah per vendor** (sub-order), **komisi platform** dihitung per item, **payout vendor** tercatat (pending).
- FR-12 (M) Halaman pesanan pembeli + detail; status pesanan.
- FR-13 (S) Review produk setelah pesanan `completed`.

### 1.4 Vendor Dashboard
- FR-14 (M) CRUD produk (nama, harga, stok, kategori, gambar URL, aktif), upload gambar (URL).
- FR-15 (M) Kelola pesanan masuk (update status: paid→shipped→completed/cancelled).
- FR-16 (M) **Pendapatan & payout**: total penjualan, komisi dipotong, payout bersih per periode.

### 1.5 Admin
- FR-17 (M) Approve/suspend vendor; lihat daftar vendor.
- FR-18 (M) Kelola kategori; pantau pesanan; **total komisi platform** & GMV.

### 1.6 Lain
- FR-19 (M) Bilingual ID/EN; dark/light (default dark).
- FR-20 (M) Audit log aksi sensitif.

## 2. Non-Functional
- NFR-01 Performance: LCP landing < 2.5s (hero 3D lazy + fallback); storefront responsif.
- NFR-02 Accessibility: WCAG 2.2 AA (kontras dark luxury dijaga).
- NFR-03 Security: RBAC, validasi Zod, rate limit, CSP, audit, anti-overposting stok saat checkout.
- NFR-04 Data integrity: checkout atomik (stok turun, order+suborder+komisi konsisten).
- NFR-05 Responsive + reduced-motion.

## 3. User Stories (kunci)
- US-01 Pembeli menjelajah katalog premium & filter cepat.
- US-02 Pembeli checkout keranjang lintas vendor → order terpisah per vendor.
- US-03 Vendor melihat pendapatan bersih setelah komisi.
- US-04 Admin approve vendor baru.
- US-05 Pembeli memberi review setelah barang diterima.

## 4. Sitemap
```
/                       → Landing sinematik (hero 3D)
/shop                   → Katalog + filter
/product/[slug]         → Detail produk
/store/[vendorSlug]     → Toko vendor
/cart                   → Keranjang
/checkout               → Checkout
/account/orders         → Pesanan pembeli (+ detail)
/account/wishlist
/vendor                 → Dashboard vendor (overview)
/vendor/products        → Kelola produk
/vendor/orders          → Pesanan masuk
/vendor/payouts         → Pendapatan & payout
/admin                  → Dashboard admin
/admin/vendors          → Approve/suspend vendor
/admin/orders           → Pantau pesanan
/admin/categories
/login /register /sell  → Auth & apply vendor
```

## 5. Acceptance Criteria (contoh)
- AC-01 Checkout 2 produk dari 2 vendor → **2 sub-order**, komisi per item benar, payout = subtotal−komisi.
- AC-02 Stok turun tepat; oversell ditolak & rollback.
- AC-03 Vendor hanya bisa edit produknya (403 untuk produk vendor lain).
- AC-04 Admin approve vendor → vendor bisa jual.
- AC-05 Landing punya hero 3D (lazy) + fallback & tetap cepat.
- AC-06 Semua teks ID & EN.
