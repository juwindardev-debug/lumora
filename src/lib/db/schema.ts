/**
 * Lumora — Database schema (Drizzle ORM / PostgreSQL).
 *
 * Premium multi-vendor marketplace. Money is stored in integer cents (*_cents).
 * Commission is expressed in basis points (bps); 1000 bps = 10% default.
 *
 * Core flow: order (buyer) -> one sub_order per vendor -> order_items
 * per item (commission snapshot) -> payout per sub_order (net = subtotal - commission).
 *
 * Integrity is enforced at the DB level (CHECK constraints in 0001_constraints.sql):
 * stock can't go negative, quantities/amounts are positive, commission can't
 * exceed the line total, and payout = subtotal - commission.
 */
import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ---------------------------------- enums ---------------------------------- */
export const userRole = pgEnum("user_role", ["customer", "vendor", "admin"]);
export const vendorStatus = pgEnum("vendor_status", ["pending", "active", "suspended"]);
export const orderStatus = pgEnum("order_status", ["pending", "paid", "cancelled"]);
export const subOrderStatus = pgEnum("sub_order_status", [
  "paid",
  "shipped",
  "completed",
  "cancelled",
]);
export const payoutStatus = pgEnum("payout_status", ["pending", "paid"]);
export const paymentMethod = pgEnum("payment_method", ["qris", "card"]);

const money = (name: string) => integer(name).notNull().default(0);

/* ---------------------------------- users ---------------------------------- */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    role: userRole("role").notNull().default("customer"),
    isActive: boolean("is_active").notNull().default(true),
    locale: text("locale").notNull().default("id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_uq").on(t.email)],
);

/* --------------------------------- vendors --------------------------------- */
export const vendors = pgTable(
  "vendors",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    logoUrl: text("logo_url"),
    status: vendorStatus("status").notNull().default("pending"),
    commissionBps: integer("commission_bps").notNull().default(1000), // 10% default
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("vendors_slug_uq").on(t.slug),
    uniqueIndex("vendors_user_uq").on(t.userId), // one store per vendor user
    index("vendors_status_idx").on(t.status),
  ],
);

/* -------------------------------- categories ------------------------------- */
export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("categories_slug_uq").on(t.slug)],
);

/* --------------------------------- products -------------------------------- */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: uuid("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    priceCents: money("price_cents"),
    stock: integer("stock").notNull().default(0),
    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("products_vendor_slug_uq").on(t.vendorId, t.slug),
    index("products_category_idx").on(t.categoryId),
    index("products_vendor_idx").on(t.vendorId),
    index("products_active_idx").on(t.isActive),
    index("products_name_idx").on(t.name),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("product_images_product_idx").on(t.productId, t.position)],
);

/* --------------------------------- reviews --------------------------------- */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    body: text("body"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("reviews_product_user_uq").on(t.productId, t.userId),
    index("reviews_product_idx").on(t.productId),
  ],
);

/* -------------------------------- addresses -------------------------------- */
export const addresses = pgTable(
  "addresses",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("Rumah"),
    recipient: text("recipient").notNull(),
    phone: text("phone").notNull(),
    line1: text("line1").notNull(),
    city: text("city").notNull(),
    postalCode: text("postal_code"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("addresses_user_idx").on(t.userId)],
);

/* ---------------------------------- orders --------------------------------- */
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    number: text("number").notNull(),
    status: orderStatus("status").notNull().default("pending"),
    subtotalCents: money("subtotal_cents"),
    totalCents: money("total_cents"),
    // Shipping + payment snapshots (immutable copy at checkout time).
    shippingRecipient: text("shipping_recipient").notNull(),
    shippingPhone: text("shipping_phone").notNull(),
    shippingLine1: text("shipping_line1").notNull(),
    shippingCity: text("shipping_city").notNull(),
    shippingPostalCode: text("shipping_postal_code"),
    paymentMethod: paymentMethod("payment_method").notNull().default("qris"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("orders_number_uq").on(t.number),
    index("orders_user_created_idx").on(t.userId, t.createdAt),
  ],
);

export const subOrders = pgTable(
  "sub_orders",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    vendorId: uuid("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "restrict" }),
    number: text("number").notNull(),
    status: subOrderStatus("status").notNull().default("paid"),
    subtotalCents: money("subtotal_cents"),
    commissionCents: money("commission_cents"),
    payoutCents: money("payout_cents"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("sub_orders_number_uq").on(t.number),
    index("sub_orders_order_idx").on(t.orderId),
    index("sub_orders_vendor_created_idx").on(t.vendorId, t.createdAt),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    subOrderId: uuid("sub_order_id")
      .notNull()
      .references(() => subOrders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    productNameSnapshot: text("product_name_snapshot").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalCents: integer("line_total_cents").notNull(),
    commissionBps: integer("commission_bps").notNull(),
    commissionCents: integer("commission_cents").notNull().default(0),
  },
  (t) => [
    index("order_items_sub_order_idx").on(t.subOrderId),
    index("order_items_product_idx").on(t.productId),
  ],
);

/* --------------------------------- payouts --------------------------------- */
export const payouts = pgTable(
  "payouts",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    vendorId: uuid("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    subOrderId: uuid("sub_order_id")
      .notNull()
      .references(() => subOrders.id, { onDelete: "cascade" }),
    amountCents: money("amount_cents"), // net to vendor
    commissionCents: money("commission_cents"), // platform cut
    status: payoutStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("payouts_sub_order_uq").on(t.subOrderId),
    index("payouts_vendor_status_idx").on(t.vendorId, t.status),
  ],
);

/* -------------------------------- wishlist --------------------------------- */
export const wishlistItems = pgTable(
  "wishlist_items",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("wishlist_user_product_uq").on(t.userId, t.productId)],
);

/* ---------------------------------- cart ----------------------------------- */
export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("cart_user_product_uq").on(t.userId, t.productId)],
);

/* -------------------------------- audit log -------------------------------- */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: uuid("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_actor_created_idx").on(t.actorId, t.createdAt)],
);

/* ------------------------------- relations --------------------------------- */
export const usersRelations = relations(users, ({ one, many }) => ({
  vendor: one(vendors, { fields: [users.id], references: [vendors.userId] }),
  addresses: many(addresses),
  orders: many(orders),
  reviews: many(reviews),
  wishlist: many(wishlistItems),
  cart: many(cartItems),
}));

export const vendorsRelations = relations(vendors, ({ one, many }) => ({
  owner: one(users, { fields: [vendors.userId], references: [users.id] }),
  products: many(products),
  subOrders: many(subOrders),
  payouts: many(payouts),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  vendor: one(vendors, { fields: [products.vendorId], references: [vendors.id] }),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  images: many(productImages),
  reviews: many(reviews),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  buyer: one(users, { fields: [orders.userId], references: [users.id] }),
  subOrders: many(subOrders),
}));

export const subOrdersRelations = relations(subOrders, ({ one, many }) => ({
  order: one(orders, { fields: [subOrders.orderId], references: [orders.id] }),
  vendor: one(vendors, { fields: [subOrders.vendorId], references: [vendors.id] }),
  items: many(orderItems),
  payout: one(payouts, { fields: [subOrders.id], references: [payouts.subOrderId] }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  subOrder: one(subOrders, { fields: [orderItems.subOrderId], references: [subOrders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));

/* ---------------------------------- types ---------------------------------- */
export type User = typeof users.$inferSelect;
export type Vendor = typeof vendors.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type SubOrder = typeof subOrders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Payout = typeof payouts.$inferSelect;
