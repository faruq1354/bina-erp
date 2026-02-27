/*
  Purpose: Add hourly bucket column for ExchangeRate and enforce uniqueness per hour.
  Safe for non-empty tables (adds nullable column first).

  Notes:
  - We intentionally do NOT touch InventoryBatch / InventoryMovement here.
  - effectiveHour is added as NULLABLE to allow migration on existing rows.
  - Unique index will allow multiple NULLs; once we backfill, we can make it NOT NULL in a later migration.
*/

-- 1) Add the new column as NULLABLE (safe for existing rows)
ALTER TABLE "ExchangeRate"
ADD COLUMN "effectiveHour" TIMESTAMP(3);

-- 2) Create unique index for (from,to,effectiveHour)
--    This enforces "one rate per hour per pair" once effectiveHour is filled.
CREATE UNIQUE INDEX "ExchangeRate_from_to_effectiveHour_key"
ON "ExchangeRate"("from", "to", "effectiveHour");