import {
  BUSINESS_PARTNER_PORTAL_DOUBT_REASON,
  BUSINESS_PARTNER_PORTAL_OPERATION_INVALID_CAUSE as CAUSE,
  BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_OPERATOR as OPERATOR,
  type BusinessPartnerPortalDoubtReason,
  type BusinessPartnerPortalDoubtReviewAction,
  type BusinessPartnerPortalDoubtReviewOperation,
} from './business-partner-portal-extraction-doubt.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES as FIXED_VALUE_TYPES,
  businessPartnerPortalConvertExtractionAnswer,
} from './business-partner-portal-extraction-step-two-field-values.function.js';
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_VALUE_TYPE as VALUE_TYPE } from './business-partner-portal-extraction-step-two-values.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoAnswer,
  BusinessPartnerPortalExtractionStepTwoReviewAnswer,
} from './business-partner-portal-extraction-step-two.types.js';

// Half a cent: the amounts are cent-rounded, so a printed figure never differs by more.
const OPERATION_TOLERANCE = 0.005;
const FLOAT_NOISE = 1e-9;

type OperationInvalidReason = Extract<
  BusinessPartnerPortalDoubtReason,
  { code: 'OPERATION_INVALID' }
>;

export interface BusinessPartnerPortalCheckedExtractionStepTwoReview {
  /** The review without the numeric header, line and tax breakdown values the checked arithmetic does not back. */
  review: BusinessPartnerPortalExtractionStepTwoReviewAnswer;
  /** The field names of the rejected values, as the actions name them. */
  rejectedFields: ReadonlySet<string>;
  /** One `OPERATION_INVALID` per false operation and per numeric value that no valid operation backs. */
  reasons: OperationInvalidReason[];
}

/**
 * Checks the arithmetic the doubt review declared, because a figure the reviewer accepts becomes
 * an accounting entry. A NUMERIC value of `review.fields` (header, line or tax breakdown row) is
 * applied only when an action names its field (`code`, `lines[N].code`, `taxBreakdowns[N].code`),
 * the operation of that action holds and the value equals its `result`, all within half a cent.
 * `add` and `subtract` hold when the operands give the result; `none` holds only with exactly ONE
 * operand equal to the result (a figure copied as printed).
 *
 * Several actions may name one field: a false `add` or `subtract` in any of them rejects the field
 * (a figure the model got wrong once is not trusted), and otherwise the LAST action naming it is
 * the one that backs the value, so the value must be its result and its operation must hold.
 *
 * The review may name a field more than once (a repeated header code, position or row): EVERY
 * entry is checked, and the field is rejected when any of them is not backed, because the
 * reconciliation applies only one of them and cannot be trusted to pick the backed one.
 *
 * A value that is not backed is not applied from any source (`rejectedFields` also drops the
 * profile answer, see `businessPartnerPortalDropRejectedAnswerValues`) and leaves one
 * `OPERATION_INVALID` whose `cause` says which of the three cases it is. Values that are not
 * numeric keep their behavior: only a false `add` or `subtract` rejects them, `none` is not
 * checked. The action stays in the history; the evidence is never checked here: the person sees it
 * next to the document. Pure.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-081
 */
export function businessPartnerPortalCheckExtractionStepTwoOperations(
  review: BusinessPartnerPortalExtractionStepTwoReviewAnswer,
): BusinessPartnerPortalCheckedExtractionStepTwoReview {
  const numericValues = numericValuesOf(review);
  const falseOperations = falseAddOrSubtractReasons(review.actions, numericValues);
  const rejectedFields = new Set(falseOperations.map(({ field }) => field));
  const unbacked = unbackedValueReasons(review.actions, numericValues, rejectedFields);

  for (const { field } of unbacked) {
    rejectedFields.add(field);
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
    reasons: [...falseOperations, ...unbacked],
  };
}

/**
 * Removes from the profile answer the values of the fields whose review action was rejected: the
 * value of that field is not applied from any source.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-081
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

/** The numeric values the review wants to apply, by the name an action gives their field. */
function numericValuesOf(
  review: BusinessPartnerPortalExtractionStepTwoReviewAnswer,
): Map<string, number[]> {
  const values = new Map<string, number[]>();
  const add = (field: string, text: string | string[] | null): void => {
    const converted =
      typeof text === 'string'
        ? businessPartnerPortalConvertExtractionAnswer(text, VALUE_TYPE.NUMBER)
        : null;

    if (converted?.isConverted && typeof converted.value === 'number') {
      // Every entry counts: the reconciliation applies one of them, and a repeated field is input
      // the code does not trust. Equal values collapse, so the same figure listed twice is one.
      const known = values.get(field) ?? [];
      if (!known.includes(converted.value)) {
        values.set(field, [...known, converted.value]);
      }
    }
  };

  for (const { code, value } of review.fields.header) {
    if (FIXED_VALUE_TYPES.HEADER[code] === VALUE_TYPE.NUMBER) {
      add(code, value);
    }
  }
  for (const { positionNumber, fields } of review.fields.lines) {
    for (const { code, value } of fields) {
      if (FIXED_VALUE_TYPES.LINE[code] === VALUE_TYPE.NUMBER) {
        add(lineFieldName(positionNumber, code), value);
      }
    }
  }
  // Every value the reconciliation reads of a tax breakdown row (percentage, base, amount) is a number.
  for (const { breakdownNumber, fields } of review.fields.taxBreakdowns) {
    for (const { code, value } of fields) {
      add(breakdownFieldName(breakdownNumber, code), value);
    }
  }

  return values;
}

function falseAddOrSubtractReasons(
  actions: readonly BusinessPartnerPortalDoubtReviewAction[],
  numericValues: ReadonlyMap<string, readonly number[]>,
): OperationInvalidReason[] {
  return actions
    .filter(({ operation }) => operation.operator !== OPERATOR.NONE && !isOperationTrue(operation))
    .map(({ field, operation }) =>
      reasonOf(CAUSE.OPERATION_FALSE, field, operation, numericValues.get(field)?.[0] ?? null),
    );
}

/**
 * The numeric values nothing backs: no action names the field, its last action is a `none` that
 * does not hold, or its result is another number than the value. A field already rejected for a
 * false operation reports that one only.
 */
function unbackedValueReasons(
  actions: readonly BusinessPartnerPortalDoubtReviewAction[],
  numericValues: ReadonlyMap<string, readonly number[]>,
  rejectedFields: ReadonlySet<string>,
): OperationInvalidReason[] {
  const reasons: OperationInvalidReason[] = [];

  for (const [field, values] of numericValues) {
    if (rejectedFields.has(field)) {
      continue;
    }

    const backing = actions.findLast((candidate) => candidate.field === field)?.operation;

    // One reason per distinct unbacked value: the field is rejected when any of its entries is.
    for (const value of values) {
      if (!backing) {
        reasons.push(reasonOf(CAUSE.NO_OPERATION, field, null, value));
      } else if (!isOperationTrue(backing)) {
        reasons.push(reasonOf(CAUSE.OPERATION_FALSE, field, backing, value));
      } else if (!isWithinTolerance(backing.result, value)) {
        reasons.push(reasonOf(CAUSE.VALUE_NOT_RESULT, field, backing, value));
      }
    }
  }

  return reasons;
}

function reasonOf(
  cause: OperationInvalidReason['cause'],
  field: string,
  operation: BusinessPartnerPortalDoubtReviewOperation | null,
  value: number | null,
): OperationInvalidReason {
  return {
    code: BUSINESS_PARTNER_PORTAL_DOUBT_REASON.OPERATION_INVALID,
    cause,
    field,
    operands: operation ? [...operation.operands] : [],
    operator: operation?.operator ?? null,
    result: operation?.result ?? null,
    value,
  };
}

function isOperationTrue({
  operands,
  operator,
  result,
}: BusinessPartnerPortalDoubtReviewOperation): boolean {
  if (operator === OPERATOR.NONE) {
    return operands.length === 1 && isWithinTolerance(operands[0]!, result);
  }

  const [first = 0, ...rest] = operands;
  const computed =
    operator === OPERATOR.ADD
      ? operands.reduce((sum, operand) => sum + operand, 0)
      : rest.reduce((difference, operand) => difference - operand, first);

  return isWithinTolerance(computed, result);
}

function isWithinTolerance(left: number, right: number): boolean {
  return Math.abs(left - right) <= OPERATION_TOLERANCE + FLOAT_NOISE;
}
