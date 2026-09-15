-- Step 1: add the column nullable — the backfill in step 2 fills what it can before this
-- migration ends; a charge with no billedAt (still pending) correctly keeps NULL forever.
ALTER TABLE "biller_charge" ADD COLUMN "billed_by_billing_run_id" uuid;
--> statement-breakpoint
-- Step 2: backfill from the invoice that covers the charge, not from "the" run for the period — a
-- period keeps FAILED and CANCELLED runs in its history too, so more than one run can match the
-- same calendar window and picking among them arbitrarily can attribute a charge to a run that
-- never actually billed it. The customer job stamps `billed_at`/`billed_by_billing_run_id` and
-- composes the invoice in the SAME step (see `biller-customer-worker.ts`), so an invoice whose
-- customer matches and whose period brackets the charge is direct proof of which run billed it;
-- `ORDER BY issued_at DESC LIMIT 1` breaks a tie deterministically in favour of the latest one.
--
-- The window is derived from the invoice's own `period` (`char(6)`, `AAAAMM`) as explicit UTC
-- instants, NOT from its stored `period_start`/`period_end` columns: those hold the CALENDAR DATE
-- (`periodStart`/`periodEnd`, not the `*Instant` pair — see `biller-customer-worker.ts` and
-- `biller-derive-period-bounds.function.ts`), so comparing `charged_at` against them directly
-- resolves the date at the SESSION time zone and can drop a charge made on the period's last day.
-- `make_date(...)` and `+ interval '1 month'` operate on a bare `date` (no time-of-day, no zone),
-- so the month/year rollover is pure calendar arithmetic; only the final `AT TIME ZONE 'UTC'`
-- attaches a zone, treating that calendar instant as UTC midnight regardless of the session's own
-- zone. The upper bound is the NEXT period's first instant, compared with strict `<` — that form
-- has no last-day edge to get wrong, unlike reproducing `23:59:59.999`.
UPDATE "biller_charge" AS c
SET "billed_by_billing_run_id" = (
	SELECT i."billing_run_id"
	FROM "biller_invoice" AS i
	WHERE i."customer_id" = c."customer_id"
		AND c."charged_at" >= (
			make_date(substring(i."period" from 1 for 4)::int, substring(i."period" from 5 for 2)::int, 1)::timestamp
			AT TIME ZONE 'UTC'
		)
		AND c."charged_at" < (
			(make_date(substring(i."period" from 1 for 4)::int, substring(i."period" from 5 for 2)::int, 1) + interval '1 month')::timestamp
			AT TIME ZONE 'UTC'
		)
	ORDER BY i."issued_at" DESC
	LIMIT 1
)
WHERE c."billed_at" IS NOT NULL
	AND c."billed_by_billing_run_id" IS NULL
	AND EXISTS (
		SELECT 1
		FROM "biller_invoice" AS i
		WHERE i."customer_id" = c."customer_id"
			AND c."charged_at" >= (
				make_date(substring(i."period" from 1 for 4)::int, substring(i."period" from 5 for 2)::int, 1)::timestamp
				AT TIME ZONE 'UTC'
			)
			AND c."charged_at" < (
				(make_date(substring(i."period" from 1 for 4)::int, substring(i."period" from 5 for 2)::int, 1) + interval '1 month')::timestamp
				AT TIME ZONE 'UTC'
			)
	);
--> statement-breakpoint
CREATE INDEX "biller_charge_billed_by_billing_run_id" ON "biller_charge" ("billed_by_billing_run_id");