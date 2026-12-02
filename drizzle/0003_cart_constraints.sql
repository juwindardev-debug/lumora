-- ===========================================================================
-- Lumora — cart constraints (M3).
-- ===========================================================================

-- Cart quantities are always positive (adding/removing is handled in code).
ALTER TABLE "cart_items"
  ADD CONSTRAINT "cart_items_qty_pos" CHECK ("quantity" > 0);
