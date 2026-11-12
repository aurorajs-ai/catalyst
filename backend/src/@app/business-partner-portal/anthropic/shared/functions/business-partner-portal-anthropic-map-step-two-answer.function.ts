import type {
  BusinessPartnerPortalExtractionStepTwoActionKind,
  BusinessPartnerPortalExtractionStepTwoAnswer,
  BusinessPartnerPortalExtractionStepTwoAnswerField,
  BusinessPartnerPortalExtractionStepTwoAnswerLine,
  BusinessPartnerPortalExtractionStepTwoOperation,
  BusinessPartnerPortalExtractionStepTwoOperator,
  BusinessPartnerPortalExtractionStepTwoReconciledValue,
  BusinessPartnerPortalExtractionStepTwoReconciliationAction,
  BusinessPartnerPortalExtractionStepTwoReconciliationAnswer,
} from '@app/business-partner-portal/shared/index.js';

const MISMATCH = 'The Anthropic answer does not match the expected shape';

/**
 * Narrows the text the model returned to the port's answer. The text crosses the trust boundary,
 * so every level is checked with a type guard and nothing is cast (HR-ACL-001). An entry without
 * `value` is the model not finding the field: it is kept as null, never dropped.
 */
export function businessPartnerPortalAnthropicMapStepTwoAnswer(
  text: string,
): BusinessPartnerPortalExtractionStepTwoAnswer {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('The Anthropic answer is not valid JSON.');
  }

  if (!isRecord(json) || !Array.isArray(json.header) || !Array.isArray(json.lines)) {
    throw new Error(`${MISMATCH}: header and lines must be lists.`);
  }

  return {
    header: json.header.map(toField),
    lines: json.lines.map(toLine),
    reconciliation: toReconciliation(json.reconciliation),
  };
}

const ACTION_KINDS: readonly string[] = ['confirm', 'correct', 'discard', 'reclassify'];
const OPERATORS: readonly string[] = ['add', 'subtract', 'none'];

function toReconciliation(
  value: unknown,
): BusinessPartnerPortalExtractionStepTwoReconciliationAnswer | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (
    !isRecord(value) ||
    !Array.isArray(value.actions) ||
    typeof value.reconciled !== 'boolean' ||
    !isRecord(value.values)
  ) {
    throw new Error(
      `${MISMATCH}: the reconciliation needs actions, a reconciled flag and values.`,
    );
  }

  return {
    actions: value.actions.map(toAction),
    reconciled: value.reconciled,
    humanReviewReason: readTextOrNull(value.humanReviewReason, 'humanReviewReason'),
    values: Object.fromEntries(
      Object.entries(value.values).map(([field, fieldValue]) => [
        field,
        toReconciledValue(fieldValue, field),
      ]),
    ),
  };
}

function toAction(entry: unknown): BusinessPartnerPortalExtractionStepTwoReconciliationAction {
  if (
    !isRecord(entry) ||
    typeof entry.field !== 'string' ||
    typeof entry.kind !== 'string' ||
    !isActionKind(entry.kind) ||
    typeof entry.explanation !== 'string' ||
    !isListOfTexts(entry.evidence)
  ) {
    throw new Error(
      `${MISMATCH}: an action needs a field, a known kind, a list of evidence texts and an explanation.`,
    );
  }

  return {
    field: entry.field,
    kind: entry.kind,
    from: toReconciledValue(entry.from, 'from'),
    to: toReconciledValue(entry.to, 'to'),
    operation: toOperation(entry.operation),
    evidence: entry.evidence,
    explanation: entry.explanation,
  };
}

function toOperation(value: unknown): BusinessPartnerPortalExtractionStepTwoOperation | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (
    !isRecord(value) ||
    !Array.isArray(value.operands) ||
    !value.operands.every((operand): operand is number => typeof operand === 'number') ||
    typeof value.operator !== 'string' ||
    !isOperator(value.operator) ||
    typeof value.result !== 'number'
  ) {
    throw new Error(
      `${MISMATCH}: an operation needs numeric operands, a known operator and a numeric result.`,
    );
  }

  return { operands: value.operands, operator: value.operator, result: value.result };
}

function toReconciledValue(
  value: unknown,
  name: string,
): BusinessPartnerPortalExtractionStepTwoReconciledValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' || typeof value === 'number') return value;

  throw new Error(`${MISMATCH}: "${name}" must be a text, a number or null.`);
}

function readTextOrNull(value: unknown, name: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') return value;

  throw new Error(`${MISMATCH}: "${name}" must be text or null.`);
}

function isActionKind(
  value: string,
): value is BusinessPartnerPortalExtractionStepTwoActionKind {
  return ACTION_KINDS.includes(value);
}

function isOperator(value: string): value is BusinessPartnerPortalExtractionStepTwoOperator {
  return OPERATORS.includes(value);
}

function toField(entry: unknown): BusinessPartnerPortalExtractionStepTwoAnswerField {
  if (!isRecord(entry) || typeof entry.code !== 'string') {
    throw new Error(`${MISMATCH}: a field entry needs a text code.`);
  }

  if (entry.value === undefined || entry.value === null) {
    return { code: entry.code, value: null };
  }

  if (typeof entry.value === 'string') {
    return { code: entry.code, value: entry.value };
  }

  if (isListOfTexts(entry.value)) {
    return { code: entry.code, value: entry.value };
  }

  throw new Error(
    `${MISMATCH}: the value of "${entry.code}" must be text, a list of texts or null.`,
  );
}

function toLine(entry: unknown): BusinessPartnerPortalExtractionStepTwoAnswerLine {
  if (
    !isRecord(entry) ||
    typeof entry.positionNumber !== 'number' ||
    !Number.isInteger(entry.positionNumber) ||
    !Array.isArray(entry.fields)
  ) {
    throw new Error(`${MISMATCH}: a line needs an integer positionNumber and a list of fields.`);
  }

  return { positionNumber: entry.positionNumber, fields: entry.fields.map(toField) };
}

function isListOfTexts(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item): item is string => typeof item === 'string');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
