export interface BillerPeriodBounds {
  /** Calendar date, `YYYY-MM-01`. */
  periodStart: string;
  /** Calendar date, the true last day of the period's month. */
  periodEnd: string;
  /** Instant, `periodStart` at `00:00:00.000Z`. Safe to compare against a `timestamptz` or a `date` column. */
  periodStartInstant: string;
  /** Instant, `periodEnd` at `23:59:59.999Z`. Safe to compare against a `timestamptz` or a `date` column. */
  periodEndInstant: string;
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Derives a billing period's (`AAAAMM`) calendar bounds AND instant bounds from pure string/table
 * arithmetic — no `Date` object is ever constructed, so the result cannot depend on the process
 * `TZ` (design F1: the previous `new Date(y, m, 0).toISOString()` built the date in LOCAL time
 * before serialising as UTC, silently losing the last calendar day in any positive-offset zone —
 * Europe/Madrid, this project's own environment, with no `TZ` pinned anywhere in `backend/`).
 *
 * The `*Instant` bounds exist because `biller_transit.occurred_at` and `biller_service.occurred_at`
 * are `timestamp with time zone`: a bare calendar-date upper bound casts to midnight, so a row
 * timestamped later on the last day of the period would silently fall outside a
 * `between: [periodStart, periodEnd]` window. Every caller windowing a `timestamptz` column by
 * period MUST use `periodStartInstant`/`periodEndInstant`, never the bare calendar dates. The same
 * instant bounds are also correct against a `date` column such as `biller_charge.charged_at`:
 * Postgres casts each bound to its date part, so the window still spans the whole period.
 *
 * Placement: `@app/biller/shared/functions/` (per `catalyst-project-structure`'s "Auxiliary /
 * helper functions" decision tree) — this pure function is consumed by files across SEVERAL
 * modules of the `biller` bounded context (the `billing-run` customer worker and cancel handler,
 * and `flows/application/render-invoice-document`'s data reader), which is the "several modules of
 * the same bounded context" tier of that tree's scope decision, not the "one module only" tier.
 */
export function billerDerivePeriodBounds(period: string): BillerPeriodBounds {
  // `period` is `char(6)` with no digit or month-range rule in the field schema, and the launch
  // handler does not check its format either, so a malformed value reaches here. Without this
  // guard the month lookup reads `undefined` and the bound becomes '2026-13-undefined', which
  // Postgres receives as a window nothing matches — a silent wrong answer where the code this
  // function replaced at least threw.
  if (!/^\d{4}(0[1-9]|1[0-2])$/.test(period)) {
    throw new Error(`'${period}' is not a period in AAAAMM format.`);
  }

  const year = Number(period.slice(0, 4));
  const month = Number(period.slice(4, 6));
  const lastDay = month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1];

  const yearPart = period.slice(0, 4);
  const monthPart = period.slice(4, 6);
  const periodStart = `${yearPart}-${monthPart}-01`;
  const periodEnd = `${yearPart}-${monthPart}-${String(lastDay).padStart(2, '0')}`;

  return {
    periodStart,
    periodEnd,
    periodStartInstant: `${periodStart}T00:00:00.000Z`,
    periodEndInstant: `${periodEnd}T23:59:59.999Z`,
  };
}
