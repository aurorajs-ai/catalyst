-- The tariff master holds only seeded demo rows, and the new mandatory `code`
-- has no value to backfill them with. Clearing the table lets the boot seeder
-- recreate the two defaults with their codes right after this migration runs,
-- so the migration applies unattended on an empty and on a seeded database
-- alike. Hand-added DML: it changes no schema, so `snapshot.json` stays valid.
DELETE FROM "biller_tariff";--> statement-breakpoint
DROP TABLE "biller_promotion";--> statement-breakpoint
ALTER TABLE "biller_tariff" ADD COLUMN "code" varchar(16) NOT NULL;--> statement-breakpoint
ALTER TABLE "biller_tariff" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "biller_device" ALTER COLUMN "tariff_id" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "biller_tariff_code" ON "biller_tariff" ("code");