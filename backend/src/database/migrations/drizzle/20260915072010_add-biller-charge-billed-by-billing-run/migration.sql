-- Step 1: add the column nullable — the backfill in step 2 fills what it can before this
-- migration ends; a charge with no billedAt (still pending) correctly keeps NULL forever.
ALTER TABLE "biller_charge" ADD COLUMN "billed_by_billing_run_id" uuid;
--> statement-breakpoint
-- Step 2: backfill from the run whose period window contains the charge. Deterministic because,
-- until this change, a period had at most one vigent run — so every already-billed charge
-- (billed_at IS NOT NULL) falls inside exactly one run's [period start, next period start) window.
UPDATE "biller_charge" AS c
SET "billed_by_billing_run_id" = r."id"
FROM "biller_billing_run" AS r
WHERE c."billed_at" IS NOT NULL
	AND c."billed_by_billing_run_id" IS NULL
	AND c."charged_at" >= to_date(r."period", 'YYYYMM')
	AND c."charged_at" < (to_date(r."period", 'YYYYMM') + interval '1 month');
--> statement-breakpoint
CREATE INDEX "biller_charge_billed_by_billing_run_id" ON "biller_charge" ("billed_by_billing_run_id");