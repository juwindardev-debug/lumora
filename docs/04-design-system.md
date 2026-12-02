# Lumora — Design System (Dark Luxury, Premium)

> DRAFT untuk review.

## 1. Arah Visual
**"Quiet luxury"** — gelap pekat, aksen emas hangat, tipografi editorial besar, whitespace lega, gerak halus. Terasa mahal & modern, bukan ramai. Bedakan dari #1 (calm teal) & #2 (indigo retail).

**Kata kunci:** dark · gold · editorial · tactile · cinematic.

## 2. Color Tokens (OKLCH, dark default)
| Token | Nilai | Pakai |
|---|---|---|
| `--bg` | oklch(0.16 0.012 280) | latar utama gelap |
| `--surface` | oklch(0.21 0.014 280) | kartu |
| `--surface-2` | oklch(0.25 0.016 280) | elevasi |
| `--border` | oklch(0.34 0.016 280) | garis |
| `--fg` | oklch(0.96 0.005 280) | teks |
| `--muted` | oklch(0.72 0.012 280) | teks sekunder |
| `--gold` | oklch(0.80 0.13 85) | aksen premium/CTA |
| `--gold-foreground` | oklch(0.20 0.03 85) | teks di atas gold |
| `--violet` | oklch(0.62 0.18 300) | aksen sekunder (gradien) |
| semantic | success/info/warning/danger (AA) | status |

Kontras **AA** wajib (gold di atas gelap ~7:1). Glassmorphism: `backdrop-blur` + border emas tipis.

## 3. Typography
- **Display:** *"Fraunces"* (serif editorial mewah) atau *"Playfair Display"* untuk heading besar.
- **Sans:** *"Inter"* (UI) · **Mono:** *"JetBrains Mono"* (SKU/harga teknis).
- Skala besar untuk hero (clamp 2.5–5rem), tracking ketat untuk display.

## 4. Motion & 3D (premium, hemat)
- **Motion**: enter/hover halus (150–300ms), stagger.
- **GSAP ScrollTrigger**: parallax/reveal di landing.
- **Lenis**: smooth scroll (landing saja).
- **Hero 3D (R3F)**: objek abstrak (mis. kristal/bola) bereaksi ke pointer; **lazy** + **fallback** statis + `reduced-motion` → statis.
- Prinsip: **subtil**, bukan berlebihan.

## 5. Komponen (shadcn + Aceternity-style, orisinal)
Button (gold primary, glass secondary), Card (glass), Input, Badge, Tabs, Dialog/Sheet (vaul), Command palette (cmdk), Carousel (embla), Table (@tanstack), Toast (sonner), ProductCard, VendorCard, RatingStars, PriceTag, Marquee, SpotlightHero, RevealOnScroll.

## 6. Layout
- **Landing**: hero full-screen (3D + headline editorial + CTA), marquee brand, featured grid (reveal), kategori, vendor unggulan, testimonial, footer.
- **Shop**: filter sidebar + grid (sticky filter), infinite/pagination.
- **Product**: galeri besar kiri, info kanan (harga gold, varian, add-to-cart, review).
- **Vendor/Admin**: dashboard gelap, tabel rapi, chart.

## 7. Accessibility
AA kontras, fokus ring emas, keyboard, `prefers-reduced-motion` (matikan 3D/animasi), alt gambar, label form.

## 8. Responsive
Desktop-first sinematik → tablet → mobile (hero ringkas, nav drawer, filter bottom-sheet).

## 9. i18n & Tema
next-intl (ID/EN), next-themes (default **dark**, opsi light).
