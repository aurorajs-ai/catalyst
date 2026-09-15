-- No backfill: nothing ever recorded which run billed a historical charge. Every reconstruction
-- tried (period window, then invoice `issued_at`) picked among candidates that the data does not
-- distinguish, and a wrong guess is unrecoverable once the cancel path trusts this column. So
-- every charge billed before this column existed keeps `billed_by_billing_run_id` NULL on purpose,
-- and the cancel handler resolves those charges by the customer/period scope the model used before
-- the column existed (see `biller-cancel-billing-run-billing-run.handler.ts`) instead of guessing
-- here. Charges billed from now on always carry the reference, stamped by the customer job itself
-- (see `biller-customer-worker.ts`).
ALTER TABLE "biller_charge" ADD COLUMN "billed_by_billing_run_id" uuid;
--> statement-breakpoint
CREATE INDEX "biller_charge_billed_by_billing_run_id" ON "biller_charge" ("billed_by_billing_run_id");
