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
import type { BusinessPartnerPortalLineTaxAmountOnlyChange } from './business-partner-portal-settle-line-tax-amounts.function.js';
import type { BusinessPartnerPortalValidateLineTaxCorrectionsResult } from './business-partner-portal-validate-line-tax-corrections.function.js';
import type { BusinessPartnerPortalValidateTaxBreakdownRemovalsResult } from './business-partner-portal-validate-tax-breakdown-removals.function.js';

/**
 * Records in the snapshot what step 2 did besides replacing values: the doubt review (its actions,
 * `reconciled` and `humanReviewReason`, without its values, which went through the reconciliation),
 * the reasons it added (`OPERATION_INVALID` per rejected action, `NOT_RECONCILED` when the model
 * could not reconcile, `REASON_UNANSWERED` per asked reason the review did not settle and
 * `LINE_TAX_CORRECTION_REJECTED` when the line tax corrections were not applied and
 * `TAX_BREAKDOWN_REMOVAL_REJECTED` when the removal of tax breakdown rows was), the rows an
 * accepted removal takes out of `taxBreakdowns`, the new tax and
 * amounts of the positions an applied set changed (`positions[N].taxes`, `positions[N].positionTotal`
 * in `replacedFields`) and one `STEP_TWO` entry in `readings` with the agent, its version, the run,
 * the model and the fields that were replaced, and under `stepTwo.requested` the profile fields this run asked
 * (`askedFields`, as submitted: never the profile as it is when the answer is collected), added to
 * what earlier runs asked so the next one asks only what is new. Without a reading the model was not
 * called (or the run failed) and nothing is recorded. Returns a copy; null without a snapshot. Pure.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-081
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
 * @rule BR-BPP-SUPPLIER-DOCUMENT-042
 */
export function businessPartnerPortalRecordExtractionStepTwo(input: {
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  review: BusinessPartnerPortalExtractionStepTwoReviewAnswer | null;
  invalidOperationReasons: readonly BusinessPartnerPortalDoubtReason[];
  /** The reasons the review was asked to answer, in the order it was given them. */
  askedReasons?: readonly BusinessPartnerPortalDoubtReason[];
  /** The verdict on the line tax corrections of the review; null when none was validated. */
  lineTax?: BusinessPartnerPortalValidateLineTaxCorrectionsResult | null;
  /** The verdict on the tax breakdown rows the review proposed to remove; null when none was validated. */
  taxBreakdownRemoval?: BusinessPartnerPortalValidateTaxBreakdownRemovalsResult | null;
  /** The tax amounts of positions whose total the field read replaced, outside any line tax change. */
  taxAmountChanges?: readonly BusinessPartnerPortalLineTaxAmountOnlyChange[];
  askedFields: readonly BusinessPartnerPortalExtractionStepTwoAskedField[];
  /** The fields no model is ever asked for: recorded as asked even when no model was called. */
  settledFields?: readonly BusinessPartnerPortalExtractionStepTwoAskedField[];
  reading: BusinessPartnerPortalExtractionStepTwoReading | null;
  entries: readonly BusinessPartnerPortalExtractionStepTwoFieldRead[];
  breakdownEntries?: readonly BusinessPartnerPortalExtractionStepTwoTaxBreakdownRead[];
}): BusinessPartnerPortalExtractionStepTwoSnapshot | null {
  if (!input.snapshot) {
    return null;
  }

  const snapshot = structuredClone(input.snapshot);

  recordAskedFields(snapshot, input.settledFields ?? []);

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

    (input.askedReasons ?? []).forEach((asked, reasonIndex) => {
      const answer = review.reasonAnswers.find((entry) => entry.reasonIndex === reasonIndex);

      if (!answer?.answered) {
        reasons.push({
          code: BUSINESS_PARTNER_PORTAL_DOUBT_REASON.REASON_UNANSWERED,
          reasonIndex,
          askedReason: asked.code,
          explanation: answer?.explanation ?? null,
        });
      }
    });

    const { lineTax } = input;

    if (lineTax?.isApplied === false) {
      reasons.push({
        code: BUSINESS_PARTNER_PORTAL_DOUBT_REASON.LINE_TAX_CORRECTION_REJECTED,
        cause: lineTax.cause,
        detail: lineTax.detail,
      });
    }

    const { taxBreakdownRemoval } = input;

    if (taxBreakdownRemoval?.isApplied === false) {
      reasons.push({
        code: BUSINESS_PARTNER_PORTAL_DOUBT_REASON.TAX_BREAKDOWN_REMOVAL_REJECTED,
        cause: taxBreakdownRemoval.cause,
        detail: taxBreakdownRemoval.detail,
      });
    }

    snapshot.doubt = {
      reasons,
      review: {
        actions: review.actions,
        reconciled: review.reconciled,
        humanReviewReason: review.humanReviewReason,
        reasonAnswers: review.reasonAnswers,
        lineTaxCorrections: review.lineTaxCorrections,
        removedTaxBreakdowns: review.removedTaxBreakdowns,
      },
    };
  }

  // The accepted rows leave the snapshot by their number, so it keeps matching the stored rows.
  if (snapshot.taxBreakdowns && input.taxBreakdownRemoval?.isApplied) {
    const numbers = input.taxBreakdownRemoval.breakdownNumbers;

    snapshot.taxBreakdowns = snapshot.taxBreakdowns.filter(
      (_row, index) => !numbers.includes(index + 1),
    );
  }

  const lineTaxFields = applyLineTax(snapshot, input.lineTax ?? null);

  for (const { positionNumber, taxAmount } of input.taxAmountChanges ?? []) {
    const entry = snapshot.positions.find(
      ({ position }) => position.positionNumber === positionNumber,
    );

    if (entry?.taxes?.[0]) {
      entry.taxes[0] = { ...entry.taxes[0], amount: taxAmount };
    }
  }

  recordAskedFields(snapshot, input.askedFields);

  snapshot.readings = [
    ...(snapshot.readings ?? []),
    {
      step: 'STEP_TWO',
      ...input.reading,
      replacedFields: [
        ...new Set([
          ...input.entries
            .filter((entry) => entry.outcome === OUTCOME.REPLACED)
            .map(({ code, positionNumber }) =>
              positionNumber === null ? code : `positions[${positionNumber}].${code}`,
            ),
          ...(input.breakdownEntries ?? [])
            .filter((entry) => entry.outcome === OUTCOME.REPLACED)
            .map(({ breakdownNumber, code }) => breakdownFieldName(breakdownNumber, code)),
          ...lineTaxFields,
        ]),
      ],
    },
  ];

  return snapshot;
}

/**
 * Writes into the snapshot the tax and the amounts an applied line tax set changed, and returns
 * the names of the fields it replaced (`positions[N].taxes`, `positions[N].positionTotal`).
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-042
 */
function applyLineTax(
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot,
  lineTax: BusinessPartnerPortalValidateLineTaxCorrectionsResult | null,
): string[] {
  if (!lineTax?.isApplied) return [];

  const replaced: string[] = [];

  for (const { positionNumber, tax, columns, taxAmount } of lineTax.positions) {
    const entry = snapshot.positions.find(
      ({ position }) => position.positionNumber === positionNumber,
    );

    if (!entry) continue;

    if (columns) {
      Object.assign(entry.position, columns);
      replaced.push(`positions[${positionNumber}].positionTotal`);
    }
    if (tax) {
      entry.taxes =
        tax.to === null
          ? []
          : [{ percentage: tax.to, ...(taxAmount === null ? {} : { amount: taxAmount }) }];
      replaced.push(`positions[${positionNumber}].taxes`);
    } else if (taxAmount !== null && entry.taxes?.[0]) {
      // Only the line amount changed: the snapshot tax keeps its percentage and takes the new tax amount.
      entry.taxes[0] = { ...entry.taxes[0], amount: taxAmount };
    }
  }

  return replaced;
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
