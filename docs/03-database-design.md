# Lumora — Database Design (PostgreSQL + Drizzle)

> DRAFT untuk review.

## 1. Prinsip
- Uang = integer cents. Harga & komisi **di-snapshot** di `order_items` (historis akurat).
- `vendor_id` pada produk; `sub_orders` per vendor dalam 1 order.
- Timestamps; index untuk katalog & laporan.

## 2. ERD (teks)
```
users 1─N vendors (owner) 
users 1─N orders (customer)
vendors 1─N products ─N product_images
categories 1─N products
products 1─N reviews
orders 1─N order_items ─N (per vendor) sub_orders
sub_orders 1─N order_items
vendors 1─N payouts
users 1─N wishlist_items ─ products
users 1─N addresses
users 1─N audit_logs
```

## 3. Tabel
### users
id, email(uniq), password_hash, name, role enum(customer,vendor,admin), locale, created_at
### vendors
id, owner_id FK users, name, slug(uniq), description, logo_url, status enum(pending,active,suspended), commission_bps int (default 1000=10%), created_at
### categories
id, name, slug(uniq), created_at
### products
id, vendor_id FK, category_id FK null, name, slug, description, price_cents, compare_at_cents null, stock int(>=0), is_active, rating_avg numeric, rating_count int, created_at
### product_images
id, product_id FK, url, sort
### reviews
id, product_id FK, user_id FK, order_item_id, rating int(1-5), comment, created_at
### addresses
id, user_id, label, recipient, phone, line1, city, postal, is_default
### orders (induk)
id, user_id(customer), number(uniq), status enum(pending_payment,paid,processing,completed,cancelled), subtotal_cents, shipping_cents, total_cents, payment_method enum(qris,card), created_at
### sub_orders (per vendor)
id, order_id FK, vendor_id FK, number, status enum(paid,shipped,completed,cancelled), subtotal_cents, commission_cents, vendor_net_cents, created_at
### order_items
id, order_id FK, sub_order_id FK, product_id, vendor_id, product_name_snapshot, unit_price_cents, quantity, line_total_cents, commission_cents, created_at
### payouts
id, vendor_id, sub_order_id, amount_cents (net), status enum(pending,paid), created_at, paid_at
### wishlist_items
id, user_id, product_id, created_at, UNIQUE(user_id,product_id)
### audit_logs
id, actor_id, action, entity_type, entity_id, metadata jsonb, created_at

## 4. Contoh DDL (inti)
```sql
create type user_role as enum ('customer','vendor','admin');
create type vendor_status as enum ('pending','active','suspended');
create type order_status as enum ('pending_payment','paid','processing','completed','cancelled');
create type suborder_status as enum ('paid','shipped','completed','cancelled');
create type payout_status as enum ('pending','paid');

create table products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors(id) on delete cascade,
  category_id uuid references categories(id),
  name text not null, slug text not null,
  description text,
  price_cents integer not null default 0,
  compare_at_cents integer,
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  rating_avg numeric(3,2) not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now()
);
```

## 5. Seed (demo)
- 6–8 vendor (fashion, home, aksesoris, seni), ~40–60 produk, beberapa kategori.
- Users: 1 admin, vendor owners, 3–4 customer.
- Orders tersebar (multi-vendor), review, wishlist, payout.
- Semua **fiktif**.
