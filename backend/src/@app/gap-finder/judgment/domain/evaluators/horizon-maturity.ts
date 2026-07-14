/**
 * Maturation tolerance window (design D1, add-gap-finder-postmortem-review) — the honesty gate of
 * the shadow cron: `ProfileProvider.getProfile().price` is always TODAY's price, never a price at
 * an arbitrary past date. A horizon is only computed when today falls inside
 * `[maturityDate, maturityDate + SHADOW_REVIEW_TOLERANCE_DAYS]` — outside that window, today's
 * live price would silently measure a DIFFERENT horizon (fabrication). With a weekly cron, this
 * window guarantees every maturity is caught by at least one run (tolerates one missed run) while
 * the unique `(decisionId, horizonMonths)` index keeps a double-catch idempotent.
 */
export const SHADOW_REVIEW_TOLERANCE_DAYS = 14;

export const HORIZON_MATURITY_STATUS = {
  /** `today < maturityDate` — the future; no review is written. */
  NOT_YET_REACHED: 'NOT_YET_REACHED',
  /** `maturityDate <= today <= maturityDate + SHADOW_REVIEW_TOLERANCE_DAYS` — compute now. */
  IN_WINDOW: 'IN_WINDOW',
  /** `today > maturityDate + SHADOW_REVIEW_TOLERANCE_DAYS` — permanent sin-dato (design D1). */
  MISSED: 'MISSED',
} as const;

export type HorizonMaturityStatus =
  (typeof HORIZON_MATURITY_STATUS)[keyof typeof HORIZON_MATURITY_STATUS];

export interface HorizonMaturity {
  maturityDate: Date;
  status: HorizonMaturityStatus;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * `decision.createdAt + horizonMonths` (calendar months, UTC midnight) — the schema's anchor for
 * the shadow window (decision.aurora.yaml: "createdAt ... el instante desde el que corren los
 * horizontes del seguimiento sombra"). Uses `Date.setUTCMonth`, so a month-end anchor (e.g.
 * 2026-08-31 + 6 months, which has no Feb 31) inherits JS day-overflow and rolls into the
 * following month (~2027-03-03) — accepted, since `SHADOW_REVIEW_TOLERANCE_DAYS` absorbs the
 * few-day drift and every horizon goes through this same formula.
 */
export function computeHorizonMaturityDate(createdAt: string | Date, horizonMonths: number): Date {
  const created = typeof createdAt === 'string' ? new Date(createdAt) : createdAt;
  const anchorMs = Date.UTC(created.getUTCFullYear(), created.getUTCMonth(), created.getUTCDate());
  const maturity = new Date(anchorMs);
  maturity.setUTCMonth(maturity.getUTCMonth() + horizonMonths);
  return maturity;
}

/**
 * Classifies `today` against the horizon's tolerance window (design D1). Both dates are truncated
 * to UTC midnight so the comparison is a clean integer day count, independent of time-of-day.
 */
export function computeHorizonMaturity(
  createdAt: string | Date,
  horizonMonths: number,
  today: Date = new Date(),
): HorizonMaturity {
  const maturityDate = computeHorizonMaturityDate(createdAt, horizonMonths);
  const todayMs = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const diffDays = Math.round((todayMs - maturityDate.getTime()) / DAY_MS);

  let status: HorizonMaturityStatus;
  if (diffDays < 0) {
    status = HORIZON_MATURITY_STATUS.NOT_YET_REACHED;
  } else if (diffDays <= SHADOW_REVIEW_TOLERANCE_DAYS) {
    status = HORIZON_MATURITY_STATUS.IN_WINDOW;
  } else {
    status = HORIZON_MATURITY_STATUS.MISSED;
  }

  return { maturityDate, status };
}
