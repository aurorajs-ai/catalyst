import type { BusinessPartnerPortalDoubtReasonAnswer } from './business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalValidateLineTaxCorrectionsResult } from './business-partner-portal-validate-line-tax-corrections.function.js';
import type { BusinessPartnerPortalValidateTaxBreakdownRemovalsResult } from './business-partner-portal-validate-tax-breakdown-removals.function.js';

/**
 * Whether the doubt review of step 2 settles the doubt of the invoice: the review was asked and
 * answered, every asked reason has an answer backed by the document, the line tax correction set
 * was applied (an empty set counts as applied), the tax breakdown removal was not rejected, no numeric value was rejected as an invalid
 * operation, the model reconciled and the invoice has a located supplier (the tax catalog exists).
 * Any one term failing leaves the invoice in review with its reasons in view. The answer of a
 * reason is the first entry for its `reasonIndex`, as the record function reads it. Pure.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
 */
export function businessPartnerPortalIsDoubtResolved(input: {
  /** How many reasons the review was asked to answer. */
  askedReasonCount: number;
  review: {
    reconciled: boolean;
    reasonAnswers: readonly BusinessPartnerPortalDoubtReasonAnswer[];
  } | null;
  /** The `OPERATION_INVALID` reasons the checks of the review raised. */
  invalidOperationCount: number;
  lineTax: BusinessPartnerPortalValidateLineTaxCorrectionsResult | null;
  /** The verdict on the tax breakdown rows the review proposed to remove; null when none was validated. */
  taxBreakdownRemoval?: BusinessPartnerPortalValidateTaxBreakdownRemovalsResult | null;
  /** The invoice has a located supplier, so the tax catalog of its country exists. */
  hasCatalog: boolean;
}): boolean {
  const { review, lineTax } = input;

  if (review === null || lineTax === null) return false;

  const isEveryReasonAnswered = Array.from({ length: input.askedReasonCount }).every(
    (_unused, reasonIndex) =>
      review.reasonAnswers.find((entry) => entry.reasonIndex === reasonIndex)?.answered === true,
  );

  return (
    lineTax.isApplied &&
    input.taxBreakdownRemoval?.isApplied !== false &&
    input.hasCatalog &&
    input.invalidOperationCount === 0 &&
    review.reconciled &&
    isEveryReasonAnswered
  );
}
