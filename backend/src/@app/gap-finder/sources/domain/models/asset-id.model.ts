/**
 * Canonical identity of a tradable asset, shared by every source port (PRD §4.3).
 * Flat by design: no source (FMP, FRED, ...) may leak its own identifier shape here.
 */
export interface AssetId {
  ticker: string;
  cik?: string;
  isin?: string;
  exchange?: string;
}

export interface BuildAssetIdInput {
  ticker: string;
  cik?: string;
  isin?: string;
  exchange?: string;
}

export function buildAssetId(input: BuildAssetIdInput): AssetId {
  const ticker = input.ticker.trim().toUpperCase();

  if (ticker.length === 0) {
    throw new Error('AssetId: ticker must not be empty.');
  }

  return {
    ticker,
    cik: input.cik,
    isin: input.isin,
    exchange: input.exchange,
  };
}
