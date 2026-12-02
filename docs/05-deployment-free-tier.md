# Lumora — Deployment (Free Tier)

> Netlify (host Next.js) + Neon Postgres **US East (Ohio)**. Pelajaran dari #1/#2 diterapkan.

## Stack deploy
- **Netlify** (Next.js runtime plugin) — SSR + Route Handlers.
- **Neon US East** — colocate dgn fungsi Netlify (latensi rendah).
- **Netlify Cron** (opsional) untuk tugas berkala.
- Env di kolom **"Live app"** (bukan "Your computer").
- `SECRETS_SCAN_OMIT_KEYS="AUTH_URL"` (URL publik di README/docs).
- Situs wajib **Public** (Manage → Who can see it) agar bisa diakses.

## Performa premium
- Hero 3D & GSAP **lazy** (dynamic import, ssr:false) → tidak membebani halaman app.
- Fallback statis bila 3D gagal / reduced-motion.
- Region DB US East untuk hindari lintas benua.

## Seed strategy
- Seed di **lokal** (cepat) → **pg_dump/restore** ke Neon (hindari ribuan insert lintas benua).

## Checklist go-live
- [ ] build hijau (lint/typecheck/test/build)
- [ ] migrasi + data ke Neon US
- [ ] env Live app terisi; deploy sukses
- [ ] Public; smoke test (landing, shop, checkout multi-vendor, vendor dashboard, admin)
- [ ] ukur LCP landing & TTFB app
- [ ] dokumentasi + demo akun + screenshot + case study

Biaya: **Rp0** dalam batas free tier.
