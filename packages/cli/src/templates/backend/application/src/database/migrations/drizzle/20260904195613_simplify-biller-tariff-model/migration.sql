-- Hand-added DML, ahead of the DDL below, because two of those statements cannot
-- run against the rows this bounded context may already hold:
--   * `biller_tariff.code` arrives NOT NULL with no value to backfill an existing
--     tariff with, and
--   * `biller_device.tariff_id` becomes NOT NULL while the previous model
--     explicitly allowed a device with no tariff yet.
-- Clearing tariffs alone would leave every device pointing at a tariff that no
-- longer exists, and `avoidConstraint: true` means no foreign key would object.
-- So the whole biller dataset goes, in dependency order. That is the same reset
-- the Excel import performs on every run, and the boot seeder recreates the two
-- default tariffs immediately afterwards; the rest is reloaded from the file.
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