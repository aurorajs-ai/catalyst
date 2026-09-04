-- Hand-added DML, ahead of the DDL below, because two of those statements cannot
-- run against the rows this bounded context may already hold:
--   * `biller_tariff.code` arrives NOT NULL with no value to backfill an existing
--     tariff with, and
--   * `biller_device.tariff_id` becomes NOT NULL while the previous model
--     explicitly allowed a device with no tariff yet.
-- Clearing tariffs alone would leave every device pointing at a tariff that no
-- longer exists, so `biller_charge`, `biller_service`, `biller_transit`,
-- `biller_device` and `biller_tariff` are all cleared, in that order. No biller
-- table declares a foreign key (`avoidConstraint: true` throughout), so nothing
-- enforces this order at the database level — it is child-to-parent by the
-- application's own reference columns (`charge`/`transit` point at `device`,
-- `device` points at `tariff`), cleared depth-first so no statement ever leaves
-- a dangling pointer behind it, even transiently.
-- `biller_customer` is deliberately left out of this list: no cleared table's
-- row is referenced BY a customer column, so a customer can never hold a
-- dangling pointer into what this migration removes, and a customer with no
-- devices left is a valid state on its own.
-- Clearing is the only route available here — see this migration's design
-- decision D7 for why the alternative (nullable column, backfill, then `SET NOT
-- NULL`) was rejected for this table at this point in the project. There is no
-- Excel import in this repository yet to reload the data afterwards; the boot
-- seeder recreates the two default tariffs immediately after migration, and a
-- future import change is expected to repopulate the rest, but that import is
-- not written and this migration does not depend on it.
-- This is DML: it changes no schema, so `snapshot.json` stays valid.
DELETE FROM "biller_charge";--> statement-breakpoint
DELETE FROM "biller_service";--> statement-breakpoint
DELETE FROM "biller_transit";--> statement-breakpoint
DELETE FROM "biller_device";--> statement-breakpoint
DELETE FROM "biller_tariff";--> statement-breakpoint
DROP TABLE "biller_promotion";--> statement-breakpoint
ALTER TABLE "biller_tariff" ADD COLUMN "code" varchar(16) NOT NULL;--> statement-breakpoint
ALTER TABLE "biller_tariff" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "biller_device" ALTER COLUMN "tariff_id" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "biller_tariff_code" ON "biller_tariff" ("code");