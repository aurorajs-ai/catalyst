import {
  BUSINESS_PARTNER_PORTAL_DOUBT_REASON,
  BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_OPERATOR as OPERATOR,
  type BusinessPartnerPortalDoubtReason,
  type BusinessPartnerPortalDoubtReviewOperation,
} from './business-partner-portal-extraction-doubt.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoAnswer,
  BusinessPartnerPortalExtractionStepTwoReviewAnswer,
} from './business-partner-portal-extraction-step-two.types.js';

// Half a cent: the amounts are cent-rounded, so a printed figure never differs by more.
const OPERATION_TOLERANCE = 0.005;
const FLOAT_NOISE = 1e-9;

export interface BusinessPartnerPortalCheckedExtractionStepTwoReview {
  /** The review without the header, line and tax breakdown values of the actions whose operation is false. */
  review: BusinessPartnerPortalExtractionStepTwoReviewAnswer;
  /** The field names of the rejected actions, as the actions name them. */
  rejectedFields: ReadonlySet<string>;
  /** One `OPERATION_INVALID` per rejected action. */
  reasons: Extract<BusinessPartnerPortalDoubtReason, { code: 'OPERATION_INVALID' }>[];
}

/**
 * Checks the arithmetic the doubt review declared: `operator(operands) = result` within half a
 * cent, only for the actions that declare an operation (`none` is not checked). A false one does
 * not apply its value and leaves the reason `OPERATION_INVALID`; the action stays in the history.
 * The evidence is never checked here: the person sees it next to the document. Pure.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-071
 */
export function businessPartnerPortalCheckExtractionStepTwoOperations(
  review: BusinessPartnerPortalExtractionStepTwoReviewAnswer,
): BusinessPartnerPortalCheckedExtractionStepTwoReview {
  const reasons: BusinessPartnerPortalCheckedExtractionStepTwoReview['reasons'] = [];
  const rejectedFields = new Set<string>();

  for (const { field, operation } of review.actions) {
    if (operation.operator === OPERATOR.NONE || isOperationTrue(operation)) {
      continue;
    }

    rejectedFields.add(field);
    reasons.push({
      code: BUSINESS_PARTNER_PORTAL_DOUBT_REASON.OPERATION_INVALID,
      field,
      operands: [...operation.operands],
      operator: operation.operator,
      result: operation.result,
    });
  }

  return {
    review: {
      ...review,
      fields: {
        ...review.fields,
        header: review.fields.header.filter(({ code }) => !rejectedFields.has(code)),
        lines: review.fields.lines.map(({ positionNumber, fields }) => ({
          positionNumber,
          fields: fields.filter(
            ({ code }) => !rejectedFields.has(lineFieldName(positionNumber, code)),
          ),
        })),
        taxBreakdowns: review.fields.taxBreakdowns.map(({ breakdownNumber, fields }) => ({
          breakdownNumber,
          fields: fields.filter(
            ({ code }) => !rejectedFields.has(breakdownFieldName(breakdownNumber, code)),
          ),
        })),
      },
    },
    rejectedFields,
    reasons,
  };
}

/**
 * Removes from the profile answer the values of the fields whose review action was rejected: the
 * value of that field is not applied from any source.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-071
 */
export function businessPartnerPortalDropRejectedAnswerValues(
  answer: BusinessPartnerPortalExtractionStepTwoAnswer,
  rejectedFields: ReadonlySet<string>,
): BusinessPartnerPortalExtractionStepTwoAnswer {
  return {
    ...answer,
    header: answer.header.filter(({ code }) => !rejectedFields.has(code)),
    lines: answer.lines.map(({ positionNumber, fields }) => ({
      positionNumber,
      fields: fields.filter(({ code }) => !rejectedFields.has(lineFieldName(positionNumber, code))),
    })),
  };
}

/** How an action names a field of a tax breakdown row: `taxBreakdowns[1].base`. */
export function breakdownFieldName(breakdownNumber: number, code: string): string {
  return `taxBreakdowns[${breakdownNumber}].${code}`;
}

/** How an action names a field of a stored line: `lines[2].positionTotal` (the positionNumber). */
export function lineFieldName(positionNumber: number, code: string): string {
  return `lines[${positionNumber}].${code}`;
}

function isOperationTrue({
  operands,
  operator,
  result,
}: BusinessPartnerPortalDoubtReviewOperation): boolean {
  const [first = 0, ...rest] = operands;
  const computed =
    operator === OPERATOR.ADD
      ? operands.reduce((sum, operand) => sum + operand, 0)
      : rest.reduce((difference, operand) => difference - operand, first);

  return Math.abs(computed - result) <= OPERATION_TOLERANCE + FLOAT_NOISE;
}
