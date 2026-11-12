import { breakdownFieldName } from './business-partner-portal-check-extraction-step-two-operations.function.js';
import { businessPartnerPortalExtractionStepTwoRequestKey } from './business-partner-portal-decide-extraction-step-two.function.js';
import {
  BUSINESS_PARTNER_PORTAL_DOUBT_REASON,
  type BusinessPartnerPortalDoubtReason,
} from './business-partner-portal-extraction-doubt.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME as OUTCOME,
  type BusinessPartnerPortalExtractionStepTwoFieldRead,
  type BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead,
} from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoAskedField,
  BusinessPartnerPortalExtractionStepTwoSnapshot,
} from './business-partner-portal-extraction-step-two-values.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoReading,
  BusinessPartnerPortalExtractionStepTwoReviewAnswer,
} from './business-partner-portal-extraction-step-two.types.js';

/**
 * Records in the snapshot what step 2 did besides replacing values: the doubt review (its actions,
 * `reconciled` and `humanReviewReason`, without its values, which went through the reconciliation),
 * the reasons it added (`OPERATION_INVALID` per rejected action, `NOT_RECONCILED` when the model
 * could not reconcile) and one `STEP_TWO` entry in `readings` with the model, the prompt version and
 * the fields that were replaced, and under `stepTwo.requested` the profile fields this run asked
 * (`askedFields`, as submitted: never the profile as it is when the answer is collected), added to
 * what earlier runs asked so the next one asks only what is new. Without a reading the model was not
 * called (or the run failed) and nothing is recorded. Returns a copy; null without a snapshot. Pure.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-071
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-070
 */
export function businessPartnerPortalRecordExtractionStepTwo(input: {
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  review: BusinessPartnerPortalExtractionStepTwoReviewAnswer | null;
  invalidOperationReasons: readonly BusinessPartnerPortalDoubtReason[];
  askedFields: readonly BusinessPartnerPortalExtractionStepTwoAskedField[];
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

  recordAskedFields(snapshot, input.askedFields);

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

// Nothing asked (only the doubt review was) leaves the snapshot without a `stepTwo` block.
function recordAskedFields(
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot,
  asked: readonly BusinessPartnerPortalExtractionStepTwoAskedField[],
): void {
  if (asked.length > 0) {
    snapshot.stepTwo = { requested: withAsked(snapshot.stepTwo?.requested, asked) };
  }
}

function withAsked(
  earlier: readonly BusinessPartnerPortalExtractionStepTwoAskedField[] = [],
  asked: readonly BusinessPartnerPortalExtractionStepTwoAskedField[],
): BusinessPartnerPortalExtractionStepTwoAskedField[] {
  const requests = new Map<string, BusinessPartnerPortalExtractionStepTwoAskedField>();

  for (const field of [...earlier, ...asked]) {
    requests.set(businessPartnerPortalExtractionStepTwoRequestKey(field), field);
  }

  return [...requests.values()];
}
