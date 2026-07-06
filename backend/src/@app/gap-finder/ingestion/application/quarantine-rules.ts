import { CanonicalAnnualFinancials } from '@app/gap-finder/sources/domain';

/**
 * Matches the values persisted into `GapFinderIngestionQuarantine.ruleViolated`
 * (`ingestion-quarantine.aurora.yaml`). Pure catalogue — no dependency on the DB layer.
 */
export const QUARANTINE_RULE = {
  MISSING_CRITICAL_FIELD: 'MISSING_CRITICAL_FIELD',
  IMPLAUSIBLE_MAGNITUDE: 'IMPLAUSIBLE_MAGNITUDE',
  /** Informational, series-level: a gap in the fiscal years. Excludes NO row. */
  NON_CONTIGUOUS_SERIES: 'NON_CONTIGUOUS_SERIES',
  MAGNITUDE_JUMP: 'MAGNITUDE_JUMP',
} as const;

export type QuarantineRule = (typeof QUARANTINE_RULE)[keyof typeof QUARANTINE_RULE];

/** Payload of the informational NON_CONTIGUOUS_SERIES violation — a series summary, not a row. */
export interface NonContiguousSeriesSummary {
  ticker: string;
  fiscalYears: number[];
  gaps: Array<{ from: number; to: number }>;
}

export interface QuarantineViolation {
  ruleViolated: QuarantineRule;
  /** Persisted verbatim into `ingestionQuarantine.payload` (G3: full payload, never a digest). */
  payload: CanonicalAnnualFinancials | NonContiguousSeriesSummary;
  source: string;
  /**
   * Present ONLY when the violation excludes that fiscal year's row from the analytical
   * tables. Informational series-level violations (NON_CONTIGUOUS_SERIES) leave it undefined:
   * a gap is recorded noisily but the valid rows around it persist normally (F5).
   */
  excludedFiscalYear?: number;
}

/** Fields whose absence makes a row unusable for the engine (Fase 3) — G3 "critical fields". */
const CRITICAL_FIELDS: Array<keyof CanonicalAnnualFinancials> = ['revenue'];

/** A >10x ratio either direction between consecutive present fiscal years is suspicious. */
const MAX_YEAR_OVER_YEAR_RATIO = 10;

function toRowViolation(
  row: CanonicalAnnualFinancials,
  ruleViolated: QuarantineRule,
): QuarantineViolation {
  return { ruleViolated, payload: row, source: row.source, excludedFiscalYear: row.fiscalYear };
}

/** G3: a row missing a critical field cannot be trusted by any downstream calculation. */
function checkCriticalFieldsPresent(row: CanonicalAnnualFinancials): QuarantineRule | null {
  const isMissing = CRITICAL_FIELDS.some(
    (field) => row[field] === undefined || row[field] === null,
  );
  return isMissing ? QUARANTINE_RULE.MISSING_CRITICAL_FIELD : null;
}

/** G3: revenue must be a plausible positive economic value. */
function checkPlausibleMagnitude(row: CanonicalAnnualFinancials): QuarantineRule | null {
  if (row.revenue !== undefined && row.revenue <= 0) {
    return QUARANTINE_RULE.IMPLAUSIBLE_MAGNITUDE;
  }
  return null;
}

/** G3: a >10x revenue swing vs the previous present year is treated as suspicious. */
function checkYearOverYearJump(
  row: CanonicalAnnualFinancials,
  previous: CanonicalAnnualFinancials | undefined,
): QuarantineRule | null {
  if (!previous || previous.revenue === undefined || previous.revenue <= 0) {
    return null;
  }
  if (row.revenue === undefined) {
    return null;
  }

  const ratio = row.revenue / previous.revenue;
  if (ratio > MAX_YEAR_OVER_YEAR_RATIO || ratio < 1 / MAX_YEAR_OVER_YEAR_RATIO) {
    return QUARANTINE_RULE.MAGNITUDE_JUMP;
  }
  return null;
}

/** G3 informational: gaps in the fiscal-year series, summarized into ONE violation. */
function checkContiguousSeries(rows: CanonicalAnnualFinancials[]): QuarantineViolation | null {
  const sorted = [...rows].sort((a, b) => a.fiscalYear - b.fiscalYear);
  const gaps: Array<{ from: number; to: number }> = [];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].fiscalYear - sorted[i - 1].fiscalYear > 1) {
      gaps.push({ from: sorted[i - 1].fiscalYear, to: sorted[i].fiscalYear });
    }
  }

  if (gaps.length === 0) {
    return null;
  }

  return {
    ruleViolated: QUARANTINE_RULE.NON_CONTIGUOUS_SERIES,
    payload: {
      ticker: sorted[0].assetId.ticker,
      fiscalYears: sorted.map((row) => row.fiscalYear),
      gaps,
    },
    source: sorted[0].source,
  };
}

/**
 * Runs every G3 rule over a series. A row surfaces AT MOST ONE exclusionary violation
 * (first match wins: missing field → implausible magnitude → jump), so quarantine entries,
 * excluded rows, and summary counts stay coherent — the old concatenation double-counted a
 * year that violated two rules (F1). The jump check compares against the last NON-excluded
 * row: an excluded spike must not become the baseline that launders its successors (G4b).
 * Gaps in the series are recorded as ONE informational NON_CONTIGUOUS_SERIES entry that
 * excludes no row (F5). Called by `IngestionService` BEFORE persisting (D6).
 */
export function findQuarantineViolations(rows: CanonicalAnnualFinancials[]): QuarantineViolation[] {
  const sorted = [...rows].sort((a, b) => a.fiscalYear - b.fiscalYear);

  const rowViolations: QuarantineViolation[] = [];
  let lastCleanRow: CanonicalAnnualFinancials | undefined;

  for (const row of sorted) {
    const rule =
      checkCriticalFieldsPresent(row) ??
      checkPlausibleMagnitude(row) ??
      checkYearOverYearJump(row, lastCleanRow);

    if (rule) {
      rowViolations.push(toRowViolation(row, rule));
    } else {
      lastCleanRow = row;
    }
  }

  const seriesNotice = checkContiguousSeries(rows);

  return seriesNotice ? [...rowViolations, seriesNotice] : rowViolations;
}
