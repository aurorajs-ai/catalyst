const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Canonical, source-agnostic historical price row (design D3, `HistoricalPriceProvider`).
 * NOT asset-scoped — `getPriceSeries(ticker, from, to)` already binds the whole array to one
 * ticker (the caller's input), so each row only carries what varies per day: the trading date,
 * the close, and the market cap on that date when the source covers it (D7 — nullable).
 */
export interface CanonicalHistoricalPrice {
  /** ISO date (yyyy-MM-dd) — the trading day this close was observed for. */
  priceDate: string;
  close: number;
  /** Market cap on `priceDate` when the source covers it (D7) — undefined, never fabricated. */
  marketCap?: number;
  source: string;
}

export function buildCanonicalHistoricalPrice(
  input: CanonicalHistoricalPrice,
): CanonicalHistoricalPrice {
  if (!ISO_DATE_PATTERN.test(input.priceDate)) {
    throw new Error(
      `CanonicalHistoricalPrice: priceDate must be an ISO date (yyyy-MM-dd), got "${input.priceDate}".`,
    );
  }

  if (!Number.isFinite(input.close) || input.close <= 0) {
    throw new Error(
      `CanonicalHistoricalPrice: close must be a positive finite number, got ${input.close}.`,
    );
  }

  if (
    input.marketCap !== undefined &&
    (!Number.isFinite(input.marketCap) || input.marketCap <= 0)
  ) {
    throw new Error(
      `CanonicalHistoricalPrice: marketCap must be a positive finite number when provided, got ${input.marketCap}.`,
    );
  }

  if (input.source.trim().length === 0) {
    throw new Error('CanonicalHistoricalPrice: source must not be empty.');
  }

  return {
    priceDate: input.priceDate,
    close: input.close,
    marketCap: input.marketCap,
    source: input.source,
  };
}
