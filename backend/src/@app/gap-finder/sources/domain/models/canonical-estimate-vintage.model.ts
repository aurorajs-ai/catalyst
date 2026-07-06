import { AssetId, BuildAssetIdInput, buildAssetId } from './asset-id.model';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Canonical analyst-estimate vintage (PRD §4.3 `EstimateVintage`). `estimateDate` is the
 * capture date of this vintage — ingestion re-stamps it to "today" on persistence
 * (ADR-004: append-only, never update) regardless of what the adapter set here.
 */
export interface CanonicalEstimateVintage {
  assetId: AssetId;
  targetFiscalYear: number;
  estimateDate: string;
  source: string;
  revenueEstimate?: number;
  epsEstimate?: number;
  revenueEstimateHigh?: number;
  revenueEstimateLow?: number;
  analystCount?: number;
}

export interface BuildCanonicalEstimateVintageInput extends Omit<
  CanonicalEstimateVintage,
  'assetId'
> {
  assetId: BuildAssetIdInput;
}

export function buildCanonicalEstimateVintage(
  input: BuildCanonicalEstimateVintageInput,
): CanonicalEstimateVintage {
  if (!Number.isInteger(input.targetFiscalYear) || input.targetFiscalYear <= 0) {
    throw new Error(
      `CanonicalEstimateVintage: targetFiscalYear must be a positive integer, got ${input.targetFiscalYear}.`,
    );
  }

  if (!ISO_DATE_PATTERN.test(input.estimateDate)) {
    throw new Error(
      `CanonicalEstimateVintage: estimateDate must be an ISO date (yyyy-MM-dd), got "${input.estimateDate}".`,
    );
  }

  if (input.source.trim().length === 0) {
    throw new Error('CanonicalEstimateVintage: source must not be empty.');
  }

  return {
    ...input,
    assetId: buildAssetId(input.assetId),
  };
}
