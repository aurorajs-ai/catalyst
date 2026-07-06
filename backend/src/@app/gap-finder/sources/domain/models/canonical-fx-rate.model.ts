const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Canonical, source-agnostic FX rate row (design D4/D1). Not asset-scoped — a pure currency
 * pair + date + rate, the unit `market-share.ts` multiplies against a company's raw revenue.
 * `rate` reads as "how many `quoteCurrency` per 1 `baseCurrency`" (base → quote).
 */
export interface CanonicalFxRate {
  baseCurrency: string;
  quoteCurrency: string;
  /** ISO date (yyyy-MM-dd) — the FRED business day this rate was published for. */
  rateDate: string;
  rate: number;
  source: string;
}

export function buildCanonicalFxRate(input: CanonicalFxRate): CanonicalFxRate {
  const baseCurrency = input.baseCurrency.trim().toUpperCase();
  const quoteCurrency = input.quoteCurrency.trim().toUpperCase();

  if (baseCurrency.length === 0) {
    throw new Error('CanonicalFxRate: baseCurrency must not be empty.');
  }

  if (quoteCurrency.length === 0) {
    throw new Error('CanonicalFxRate: quoteCurrency must not be empty.');
  }

  if (!ISO_DATE_PATTERN.test(input.rateDate)) {
    throw new Error(
      `CanonicalFxRate: rateDate must be an ISO date (yyyy-MM-dd), got "${input.rateDate}".`,
    );
  }

  if (!Number.isFinite(input.rate) || input.rate <= 0) {
    throw new Error(`CanonicalFxRate: rate must be a positive finite number, got ${input.rate}.`);
  }

  if (input.source.trim().length === 0) {
    throw new Error('CanonicalFxRate: source must not be empty.');
  }

  return {
    baseCurrency,
    quoteCurrency,
    rateDate: input.rateDate,
    rate: input.rate,
    source: input.source,
  };
}
