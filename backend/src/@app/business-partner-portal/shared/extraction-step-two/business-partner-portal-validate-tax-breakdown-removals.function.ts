import { businessPartnerPortalRoundAmount as round } from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';
import {
  BUSINESS_PARTNER_PORTAL_TAX_BREAKDOWN_REMOVAL_REJECTION_CAUSE as CAUSE,
  type BusinessPartnerPortalRemovedTaxBreakdown,
  type BusinessPartnerPortalTaxBreakdownRemovalRejectionCause,
} from './business-partner-portal-extraction-doubt.types.js';

/** A stored breakdown row as the validation compares it, with the values after the review's corrections. */
export interface BusinessPartnerPortalTaxBreakdownRemovalRow {
  breakdownNumber: number;
  base: number | null;
  amount: number | null;
  /** A person changed the row after step 1: the review cannot remove it. */
  isHumanCorrected: boolean;
}

export interface BusinessPartnerPortalValidateTaxBreakdownRemovalsInput {
  removals: readonly BusinessPartnerPortalRemovedTaxBreakdown[];
  breakdowns: readonly BusinessPartnerPortalTaxBreakdownRemovalRow[];
  subtotal: number;
  total: number;
  /** The `totalAmountTolerance` of the legal entity. */
  tolerance: number;
}

export type BusinessPartnerPortalValidateTaxBreakdownRemovalsResult =
  | { isApplied: true; breakdownNumbers: number[] }
  | {
      isApplied: false;
      cause: BusinessPartnerPortalTaxBreakdownRemovalRejectionCause;
      detail: string;
    };

const rejected = (
  cause: BusinessPartnerPortalTaxBreakdownRemovalRejectionCause,
  detail: string,
): BusinessPartnerPortalValidateTaxBreakdownRemovalsResult => ({
  isApplied: false,
  cause,
  detail,
});

/**
 * Validates the tax breakdown rows the doubt review proposed to remove and, when they hold,
 * returns their numbers. It is all or nothing: every condition must hold or nothing is removed.
 *
 * 1. Every row number exists.
 * 2. No targeted row carries a human correction.
 * 3. Without them, the bases of the remaining rows add up to the header subtotal and the subtotal
 *    plus the amounts of the remaining rows equals the total, both within `tolerance`.
 *
 * This is not the total arithmetic of BR-BPP-PURCHASE-INVOICE-HEADER-074 (no sign, withholding or
 * pass-through handling): a null base or amount counts as 0 and an invoice whose remaining rows
 * include a withholding is rejected with `TOTALS_MISMATCH`.
 *
 * An empty list is applied without looking at the totals. Pure.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
 */
export function businessPartnerPortalValidateTaxBreakdownRemovals(
  input: BusinessPartnerPortalValidateTaxBreakdownRemovalsInput,
): BusinessPartnerPortalValidateTaxBreakdownRemovalsResult {
  const { removals, breakdowns, subtotal, total, tolerance } = input;
  const numbers = [...new Set(removals.map(({ breakdownNumber }) => breakdownNumber))];

  if (numbers.length === 0) return { isApplied: true, breakdownNumbers: [] };

  for (const number of numbers) {
    const target = breakdowns.find(({ breakdownNumber }) => breakdownNumber === number);

    if (!target) {
      return rejected(CAUSE.UNKNOWN_BREAKDOWN, `Tax breakdown row ${number} does not exist.`);
    }
    if (target.isHumanCorrected) {
      return rejected(
        CAUSE.HUMAN_CORRECTION,
        `Tax breakdown row ${number} was corrected by a person after step 1.`,
      );
    }
  }

  const remaining = breakdowns.filter(({ breakdownNumber }) => !numbers.includes(breakdownNumber));
  const bases = round(remaining.reduce((acc, { base }) => acc + (base ?? 0), 0));
  const amounts = round(remaining.reduce((acc, { amount }) => acc + (amount ?? 0), 0));

  if (Math.abs(round(bases - subtotal)) > tolerance) {
    return rejected(
      CAUSE.TOTALS_MISMATCH,
      `Without the removed rows the bases add up to ${bases} and the subtotal is ${subtotal}.`,
    );
  }
  if (Math.abs(round(subtotal + amounts - total)) > tolerance) {
    return rejected(
      CAUSE.TOTALS_MISMATCH,
      `Without the removed rows subtotal ${subtotal} + tax ${amounts} is not the total ${total}.`,
    );
  }

  return { isApplied: true, breakdownNumbers: numbers };
}
