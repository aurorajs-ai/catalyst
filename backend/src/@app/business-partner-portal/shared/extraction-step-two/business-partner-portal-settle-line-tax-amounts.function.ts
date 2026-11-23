import { businessPartnerPortalLineTaxAmount } from '../purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.js';
import type {
  BusinessPartnerPortalLineTaxPositionChange,
  BusinessPartnerPortalValidateLineTaxCorrectionsResult,
} from './business-partner-portal-validate-line-tax-corrections.function.js';

/** The tax row amount a replaced line total leaves stale when no line tax correction covers it. */
export interface BusinessPartnerPortalLineTaxAmountOnlyChange {
  positionNumber: number;
  taxAmount: number;
}

/**
 * Settles the tax row amount of the positions whose `positionTotal` the generic field read replaced
 * (the line tax correction validation only sees the stored total). The final total is, in order:
 * the line tax correction columns, the field read value, the stored one. A tax-only correction
 * takes its amount from the replaced total; a position with a stored tax and no correction gets an
 * amount-only change; a position without a tax gets nothing. Pure.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-042
 * @rule BR-BPP-SUPPLIER-DOCUMENT-043
 */
export function businessPartnerPortalSettleLineTaxAmounts(input: {
  lineTax: BusinessPartnerPortalValidateLineTaxCorrectionsResult | null;
  /** The position writes of the reconciliation: `fixed.positionTotal` is the replaced total. */
  positionWrites: readonly { positionNumber: number; fixed: Record<string, unknown> }[];
  /** The tax percentage each position stores now; null when it stores none. */
  positions: readonly { positionNumber: number; taxRate: number | null }[];
}): {
  lineTax: BusinessPartnerPortalValidateLineTaxCorrectionsResult | null;
  amountOnly: BusinessPartnerPortalLineTaxAmountOnlyChange[];
} {
  const { lineTax, positionWrites, positions } = input;
  const replacedTotals = new Map<number, number>();

  for (const { positionNumber, fixed } of positionWrites) {
    if (fixed.positionTotal !== undefined) {
      replacedTotals.set(positionNumber, Number(fixed.positionTotal));
    }
  }

  if (replacedTotals.size === 0) return { lineTax, amountOnly: [] };

  const storedRateOf = (positionNumber: number): number | null =>
    positions.find((position) => position.positionNumber === positionNumber)?.taxRate ?? null;
  const covered = new Set<number>();
  let settled = lineTax;

  if (lineTax?.isApplied) {
    settled = {
      isApplied: true,
      positions: lineTax.positions.map((change): BusinessPartnerPortalLineTaxPositionChange => {
        covered.add(change.positionNumber);
        const total = replacedTotals.get(change.positionNumber);

        if (total === undefined || change.columns) return change;

        const rate = change.tax ? change.tax.to : storedRateOf(change.positionNumber);

        return {
          ...change,
          taxAmount: rate === null ? null : businessPartnerPortalLineTaxAmount(total, rate),
        };
      }),
    };
  }

  const amountOnly: BusinessPartnerPortalLineTaxAmountOnlyChange[] = [];

  for (const [positionNumber, total] of replacedTotals) {
    const rate = storedRateOf(positionNumber);

    if (!covered.has(positionNumber) && rate !== null) {
      amountOnly.push({
        positionNumber,
        taxAmount: businessPartnerPortalLineTaxAmount(total, rate),
      });
    }
  }

  return { lineTax: settled, amountOnly };
}
