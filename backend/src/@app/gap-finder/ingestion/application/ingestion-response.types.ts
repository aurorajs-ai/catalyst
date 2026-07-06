export const COMPANY_INGESTION_STATUS = {
  INGESTED: 'ingested',
  CACHED: 'cached',
  DEGRADED: 'degraded',
} as const;

export type CompanyIngestionStatus =
  (typeof COMPANY_INGESTION_STATUS)[keyof typeof COMPANY_INGESTION_STATUS];

export interface CompanyIngestionResult {
  ticker: string;
  status: CompanyIngestionStatus;
  ingestedYears: number;
  /** analystEstimate ROWS inserted in this run — one vintage spans several rows (one per target year). */
  estimateRows: number;
  /** Rows EXCLUDED from the analytical tables by an exclusionary violation. */
  quarantinedRows: number;
  /** ALL ingestionQuarantine entries written, including informational series-level notices (G4a). */
  quarantineEntries: number;
  /** Present only when status is `degraded` — the typed source error name + message. */
  degradedReason?: string;
}

export interface IngestionSummaryTotals {
  ingested: number;
  cached: number;
  quarantined: number;
  degraded: number;
}

/** One `(baseCurrency, fiscalPeriodEnd)` pair the group needed but FRED does not cover (D5/FR-18). */
export interface FxDegradedPair {
  baseCurrency: string;
  rateDate: string;
  reason: string;
}

/** Design D8 (Option B) — group-level FX resolution summary, run once after all companies. */
export interface FxResolutionSummary {
  /** New `fx-rate` rows created this run (deduplicated pairs, D6 idempotency already applied). */
  resolvedPairs: number;
  /** Pairs that already had a persisted row — skipped, not re-created (D6). */
  skippedExistingPairs: number;
  /** Pairs FRED could not resolve — annotated, never fabricated (D5). */
  degraded: FxDegradedPair[];
}

/**
 * Synchronous response contract of `POST /api/gap-finder/ingestion/ingest` (design D7).
 * Fase 5's n8n orchestration consumes this shape; a future async 202 keeps it intact.
 */
export interface IngestionSummary {
  target: CompanyIngestionResult;
  peers: CompanyIngestionResult[];
  totals: IngestionSummaryTotals;
  fx: FxResolutionSummary;
}

export interface IngestTickerPeerOverrides {
  add?: string[];
  remove?: string[];
}

export interface IngestTickerInput {
  ticker: string;
  force?: boolean;
  peerOverrides?: IngestTickerPeerOverrides;
}

/**
 * Result of `IngestionService.ingestHistoricalPriceSeries` — a DIRECTED BACKFILL (design D10 of
 * add-gap-finder-historical-price), not part of the automatic `ingestTicker` group flow. Mirrors
 * `FxResolutionSummary`'s shape: resolved/skipped counts plus an honest degradation reason,
 * never a fabricated row (D5/FR-18).
 */
export interface HistoricalPriceIngestionResult {
  ticker: string;
  /** New `historical-price` rows created this run (deduplicated by resolved priceDate). */
  resolvedRows: number;
  /** Rows skipped because that (companyId, priceDate) already existed — cross-run or intra-batch. */
  skippedExistingRows: number;
  /**
   * Rows that failed to persist (rejected by the per-row fallback after a rejected batch insert)
   * and were dropped rather than aborting the rest of the ticker's backfill (D5/FR-18).
   */
  degradedRows: number;
  /** Present only when the source could not resolve the series at all (typed error name + message). */
  degradedReason?: string;
}
