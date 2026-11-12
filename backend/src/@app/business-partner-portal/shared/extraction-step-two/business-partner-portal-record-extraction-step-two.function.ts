import { breakdownFieldName } from './business-partner-portal-check-extraction-step-two-operations.function.js';
import {
  BUSINESS_PARTNER_PORTAL_DOUBT_REASON,
  type BusinessPartnerPortalDoubtReason,
} from './business-partner-portal-extraction-doubt.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME as OUTCOME,
  type BusinessPartnerPortalExtractionStepTwoFieldRead,
  type BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead,
} from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoReading,
  BusinessPartnerPortalExtractionStepTwoReviewAnswer,
} from './business-partner-portal-extraction-step-two.types.js';

/**
 * Records in the snapshot what step 2 did besides replacing values: the doubt review (its actions,
 * `reconciled` and `humanReviewReason`, without its values, which went through the reconciliation),
 * the reasons it added (`OPERATION_INVALID` per rejected action, `NOT_RECONCILED` when the model
 * could not reconcile) and one `STEP_TWO` entry in `readings` with the model, the prompt version and
 * the fields that were replaced. Without a reading the model was not called and nothing is recorded.
 * Returns a copy; null without a snapshot. Pure.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-071
 */
export function businessPartnerPortalRecordExtractionStepTwo(input: {
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  review: BusinessPartnerPortalExtractionStepTwoReviewAnswer | null;
  invalidOperationReasons: readonly BusinessPartnerPortalDoubtReason[];
  reading: BusinessPartnerPortalExtractionStepTwoReading | null;
  entries: readonly BusinessPartnerPortalExtractionStepTwoFieldRead[];
  breakdownEntries?: readonly BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead[];
}): BusinessPartnerPortalExtractionStepTwoSnapshot | null {
  if (!input.snapshot) {
    return null;
  }

  const snapshot = structuredClone(input.snapshot);

  if (!input.reading) {
    return snapshot;
  }

  const { review } = input;

  if (review) {
    const reasons: BusinessPartnerPortalDoubtReason[] = [
      ...(snapshot.doubt?.reasons ?? []),
      ...input.invalidOperationReasons,
    ];

    if (!review.reconciled) {
      reasons.push({
        code: BUSINESS_PARTNER_PORTAL_DOUBT_REASON.NOT_RECONCILED,
        humanReviewReason: review.humanReviewReason,
      });
    }

    snapshot.doubt = {
      reasons,
      review: {
        actions: review.actions,
        reconciled: review.reconciled,
        humanReviewReason: review.humanReviewReason,
      },
    };
  }

  snapshot.readings = [
    ...(snapshot.readings ?? []),
    {
      step: 'STEP_TWO',
      model: input.reading.model,
      promptVersion: input.reading.promptVersion,
      replacedFields: [
        ...input.entries
          .filter((entry) => entry.outcome === OUTCOME.REPLACED)
          .map(({ code, positionNumber }) =>
            positionNumber === null ? code : `positions[${positionNumber}].${code}`,
          ),
        ...(input.breakdownEntries ?? [])
          .filter((entry) => entry.outcome === OUTCOME.REPLACED)
          .map(({ breakdownNumber, code }) => breakdownFieldName(breakdownNumber, code)),
      ],
    },
  ];

  return snapshot;
}
