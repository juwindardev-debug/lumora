-- ===========================================================================
-- Lumora — business constraints (integrity at the database level).
-- These complement the atomic checkout logic (conditional UPDATE ... WHERE
-- stock >= qty) and make the commission/payout math impossible to corrupt.
-- ===========================================================================

-- Stock can never go negative (anti-oversell at rest).
ALTER TABLE "products"
  ADD CONSTRAINT "products_stock_nonneg" CHECK ("stock" >= 0);

-- Prices must be non-negative.
ALTER TABLE "products"
  ADD CONSTRAINT "products_price_nonneg" CHECK ("price_cents" >= 0);

-- Vendor commission rate is a valid basis-point value (0%..100%).
ALTER TABLE "vendors"
  ADD CONSTRAINT "vendors_commission_bps_range" CHECK ("commission_bps" >= 0 AND "commission_bps" <= 10000);

-- Order totals must be non-negative.
ALTER TABLE "orders"
  ADD CONSTRAINT "orders_subtotal_nonneg" CHECK ("subtotal_cents" >= 0),
  ADD CONSTRAINT "orders_total_nonneg" CHECK ("total_cents" >= 0);

-- Sub-order money must be consistent: payout is exactly subtotal minus commission.
ALTER TABLE "sub_orders"
  ADD CONSTRAINT "sub_orders_subtotal_nonneg" CHECK ("subtotal_cents" >= 0),
  ADD CONSTRAINT "sub_orders_commission_nonneg" CHECK ("commission_cents" >= 0),
  ADD CONSTRAINT "sub_orders_payout_nonneg" CHECK ("payout_cents" >= 0),
  ADD CONSTRAINT "sub_orders_payout_consistent" CHECK ("payout_cents" = "subtotal_cents" - "commission_cents");

-- Order line items: positive quantity, sane money, commission within bounds.
ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_qty_pos" CHECK ("quantity" > 0),
  ADD CONSTRAINT "order_items_unit_price_nonneg" CHECK ("unit_price_cents" >= 0),
  ADD CONSTRAINT "order_items_line_total_nonneg" CHECK ("line_total_cents" >= 0),
  ADD CONSTRAINT "order_items_commission_bps_range" CHECK ("commission_bps" >= 0 AND "commission_bps" <= 10000),
  ADD CONSTRAINT "order_items_commission_nonneg" CHECK ("commission_cents" >= 0),
  ADD CONSTRAINT "order_items_commission_le_total" CHECK ("commission_cents" <= "line_total_cents");

-- Payouts mirror the sub-order money and must be non-negative.
ALTER TABLE "payouts"
  ADD CONSTRAINT "payouts_amount_nonneg" CHECK ("amount_cents" >= 0),
  ADD CONSTRAINT "payouts_commission_nonneg" CHECK ("commission_cents" >= 0);

-- Reviews use a 1..5 star scale.
ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5);
