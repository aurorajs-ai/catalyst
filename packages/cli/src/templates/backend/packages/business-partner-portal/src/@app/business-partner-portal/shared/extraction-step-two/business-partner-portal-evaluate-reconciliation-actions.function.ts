import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES,
  businessPartnerPortalConvertExtractionAnswer,
  businessPartnerPortalToComparableExtractionValue,
} from './business-partner-portal-extraction-step-two-field-values.function.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_AMOUNT_FIELDS,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_FIELDS,
} from './business-partner-portal-extraction-step-two-reconciled-fields.constant.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ACTION_OUTCOME as OUTCOME,
  type BusinessPartnerPortalExtractionStepTwoActionEvaluation,
  type BusinessPartnerPortalExtractionStepTwoActionOutcome,
} from './business-partner-portal-extraction-step-two-reconciliation-actions.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ACTION_KIND as KIND,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OPERATOR as OPERATOR,
  type BusinessPartnerPortalExtractionStepTwoOperation,
  type BusinessPartnerPortalExtractionStepTwoReconciliationAction,
} from './business-partner-portal-extraction-step-two.types.js';

const RECONCILED_FIELDS: readonly string[] =
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_FIELDS;
const AMOUNT_FIELDS: readonly string[] =
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_AMOUNT_FIELDS;
const HEADER_TYPES = BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES.HEADER;
const HEADER_TEXT_CONSTRAINTS =
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_TEXT_CONSTRAINTS.HEADER;

// One cent of rounding, the tolerance of the doubt check too. Compared in integer cents.
const TOLERANCE_CENTS = 1;

const toCents = (amount: number): number => Math.round(amount * 100);
const withinTolerance = (left: number, right: number): boolean =>
  Math.abs(toCents(left) - toCents(right)) <= TOLERANCE_CENTS;

type Candidate = { index: number; value: string | number };

/**
 * Decides, for each action the model answered, whether the code may apply it. An amount only
 * changes when the operation the model declared holds in integer cents (tolerance of one cent):
 * only arithmetic the code checked may change a figure, and the evidence quotes are checked by the
 * reviewer beside the document, never here. Each action gets exactly one outcome:
 *
 * - `CONFIRMED`: a `confirm` action; it writes nothing.
 * - `NOT_APPLICABLE`: its field is not one of the seven reconciled header fields.
 * - `INVALID_ARITHMETIC`: its operation does not hold, or an amount field has no operation, or its
 *   `to` is more than a cent away from the result of its operation.
 * - `UNREADABLE`: its `to` cannot be read with the rule of the column it targets (an amount that is
 *   not a number, a currency that is not three letters, a text over its column, a date that is not
 *   an ISO calendar day, or nothing at all).
 * - `KEPT_HUMAN_CORRECTION`: the stored value no longer equals the step 1 value of the snapshot.
 * - `SUPERSEDED` / `APPLIED`: among the valid changing actions of one field, the last one is applied
 *   and the earlier ones are superseded.
 *
 * `reconciled` plays no part: valid actions apply whether the model says it reconciled or not.
 * Pure: it mutates nothing it receives.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 */
export function businessPartnerPortalEvaluateReconciliationActions(
  actions: readonly BusinessPartnerPortalExtractionStepTwoReconciliationAction[],
  snapshotHeader: Readonly<Record<string, unknown>>,
  currentHeader: Readonly<Record<string, unknown>>,
): BusinessPartnerPortalExtractionStepTwoActionEvaluation {
  const outcomes: BusinessPartnerPortalExtractionStepTwoActionOutcome[] = [];
  const lastCandidate = new Map<string, Candidate>();

  actions.forEach((action, index) => {
    const decided = decide(action, snapshotHeader, currentHeader);

    if (decided.outcome !== OUTCOME.APPLIED) {
      outcomes[index] = decided.outcome;
      return;
    }

    const known = lastCandidate.get(action.field);
    if (known) {
      outcomes[known.index] = OUTCOME.SUPERSEDED;
    }
    lastCandidate.set(action.field, { index, value: decided.value });
    outcomes[index] = OUTCOME.APPLIED;
  });

  const changes: Record<string, string | number> = {};
  for (const [field, { value }] of lastCandidate) {
    changes[field] = value;
  }

  return {
    actions: actions.map((action, index) => ({ ...action, outcome: outcomes[index]! })),
    changes,
  };
}

type Decided =
  | { outcome: Exclude<BusinessPartnerPortalExtractionStepTwoActionOutcome, 'APPLIED'> }
  | { outcome: 'APPLIED'; value: string | number };

function decide(
  action: BusinessPartnerPortalExtractionStepTwoReconciliationAction,
  snapshotHeader: Readonly<Record<string, unknown>>,
  currentHeader: Readonly<Record<string, unknown>>,
): Decided {
  if (action.kind === KIND.CONFIRM) {
    return { outcome: OUTCOME.CONFIRMED };
  }

  if (!RECONCILED_FIELDS.includes(action.field)) {
    return { outcome: OUTCOME.NOT_APPLICABLE };
  }

  const isAmount = AMOUNT_FIELDS.includes(action.field);

  if (!isArithmeticValid(action, isAmount)) {
    return { outcome: OUTCOME.INVALID_ARITHMETIC };
  }

  const value = readValue(action);
  if (value === null) {
    return { outcome: OUTCOME.UNREADABLE };
  }

  if (!isStillMachineWritten(action.field, snapshotHeader, currentHeader)) {
    return { outcome: OUTCOME.KEPT_HUMAN_CORRECTION };
  }

  return { outcome: OUTCOME.APPLIED, value };
}

function isArithmeticValid(
  action: BusinessPartnerPortalExtractionStepTwoReconciliationAction,
  isAmount: boolean,
): boolean {
  const { operation } = action;

  if (!operation) {
    // A figure only changes with arithmetic the code can check.
    return !isAmount;
  }

  if (!holds(operation)) {
    return false;
  }

  // A `to` that is not a number is not an arithmetic failure: it is unreadable (see `readValue`).
  return !isAmount || typeof action.to !== 'number' || withinTolerance(action.to, operation.result);
}

function holds(operation: BusinessPartnerPortalExtractionStepTwoOperation): boolean {
  const { operands, operator, result } = operation;

  if (operands.length === 0 || !operands.every(Number.isFinite) || !Number.isFinite(result)) {
    return false;
  }

  if (operator === OPERATOR.NONE) {
    return operands.length === 1 && withinTolerance(operands[0]!, result);
  }

  const [first, ...rest] = operands as [number, ...number[]];
  const total =
    operator === OPERATOR.ADD
      ? rest.reduce((sum, operand) => sum + operand, first)
      : rest.reduce((difference, operand) => difference - operand, first);

  return withinTolerance(total, result);
}

// The value to write, read with the rule of the column; null when the column cannot receive it.
function readValue(
  action: BusinessPartnerPortalExtractionStepTwoReconciliationAction,
): string | number | null {
  const type = HEADER_TYPES[action.field];

  if (AMOUNT_FIELDS.includes(action.field)) {
    return typeof action.to === 'number' && Number.isFinite(action.to)
      ? toCents(action.to) / 100
      : null;
  }

  if (typeof action.to !== 'string' || type === undefined) {
    return null;
  }

  const converted = businessPartnerPortalConvertExtractionAnswer(
    action.to,
    type,
    HEADER_TEXT_CONSTRAINTS[action.field],
  );

  return converted.isConverted && typeof converted.value !== 'boolean' ? converted.value : null;
}

// A person who changed the stored value after step 1 owns it: the snapshot holds what step 1 read.
function isStillMachineWritten(
  field: string,
  snapshotHeader: Readonly<Record<string, unknown>>,
  currentHeader: Readonly<Record<string, unknown>>,
): boolean {
  const type = HEADER_TYPES[field]!;

  return (
    businessPartnerPortalToComparableExtractionValue(currentHeader[field], type) ===
    businessPartnerPortalToComparableExtractionValue(snapshotHeader[field], type)
  );
}
