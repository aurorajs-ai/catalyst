/**
 * Typed errors of the engine flow — thrown by `EngineInputAssembler`, translated to HTTP by the
 * `ComputeStudyHandler` composite (HR-FLOWS-001: error mapping lives in the handler, transports
 * stay parse-only). Same pattern as `sources/domain/errors` for the ingestion flow.
 */

/** The requested ticker has no `company` row — it must be ingested before computing a study. */
export class CompanyNotIngestedError extends Error {
  constructor(public readonly ticker: string) {
    super(`Company "${ticker}" is not ingested — run gap-finder ingestion for it first`);
    this.name = 'CompanyNotIngestedError';
  }
}

/**
 * The TARGET has no way to be priced at `asOfDate` (add-gap-finder-historical-price, design D5 —
 * relaxes Fase 3's D2). A `marketSnapshot` from the caller is now an OPTIONAL override, and a
 * persisted `historical-price` row is the normal path — this error fires only when NEITHER
 * exists: no override AND no resolvable historical price on or before `asOfDate`. A study
 * without any way to price its target cannot be computed, and that must be said out loud, never
 * silently faked.
 */
export class MissingMarketSnapshotError extends Error {
  constructor(public readonly asOfDate: string) {
    super(
      `compute with asOfDate "${asOfDate}" has no way to price the target — ` +
        'no persisted historical price on or before that date, and no explicit marketSnapshot override was provided',
    );
    this.name = 'MissingMarketSnapshotError';
  }
}

/** The live ProfileProvider returned no usable price for the target — no quote, no study. */
export class MarketSnapshotUnavailableError extends Error {
  constructor(public readonly ticker: string) {
    super(`No live price available for "${ticker}" — cannot compute a study without a quote`);
    this.name = 'MarketSnapshotUnavailableError';
  }
}
