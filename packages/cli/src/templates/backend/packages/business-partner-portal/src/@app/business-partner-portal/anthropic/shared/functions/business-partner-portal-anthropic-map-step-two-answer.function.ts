import type {
  BusinessPartnerPortalExtractionStepTwoAnswer,
  BusinessPartnerPortalExtractionStepTwoAnswerField,
  BusinessPartnerPortalExtractionStepTwoAnswerLine,
  BusinessPartnerPortalExtractionStepTwoAnswerTaxBreakdown,
} from '@app/business-partner-portal/shared/index.js';
import {
  BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_ACTION_KIND,
  BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_OPERATOR,
  type BusinessPartnerPortalDoubtReasonAnswer,
  type BusinessPartnerPortalDoubtReviewAction,
  type BusinessPartnerPortalDoubtReviewActionKind,
  type BusinessPartnerPortalDoubtReviewOperator,
  type BusinessPartnerPortalExtractionStepTwoReviewAnswer,
  type BusinessPartnerPortalLineTaxCorrection,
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

  const answer: BusinessPartnerPortalExtractionStepTwoAnswer = {
    header: json.header.map(toField),
    lines: json.lines.map(toLine),
  };

  // The review is left out when none was asked, so a profile-only answer keeps its shape.
  return json.review === undefined || json.review === null
    ? answer
    : { ...answer, review: toReview(json.review) };
}

function toReview(entry: unknown): BusinessPartnerPortalExtractionStepTwoReviewAnswer {
  if (
    !isRecord(entry) ||
    !isRecord(entry.fields) ||
    !Array.isArray(entry.fields.header) ||
    !Array.isArray(entry.fields.lines) ||
    !Array.isArray(entry.fields.taxBreakdowns) ||
    !Array.isArray(entry.actions) ||
    !Array.isArray(entry.reasonAnswers) ||
    !Array.isArray(entry.lineTaxCorrections) ||
    typeof entry.reconciled !== 'boolean' ||
    !isNullableText(entry.humanReviewReason)
  ) {
    throw new Error(
      `${MISMATCH}: a review needs fields (header, lines and taxBreakdowns), a list of actions, reconciled and humanReviewReason.`,
    );
  }

  return {
    fields: {
      header: entry.fields.header.map(toField),
      lines: entry.fields.lines.map(toLine),
      taxBreakdowns: entry.fields.taxBreakdowns.map(toTaxBreakdown),
    },
    actions: entry.actions.map(toAction),
    reconciled: entry.reconciled,
    humanReviewReason: entry.humanReviewReason,
    reasonAnswers: entry.reasonAnswers.map(toReasonAnswer),
    lineTaxCorrections: entry.lineTaxCorrections.map(toLineTaxCorrection),
  };
}

function toReasonAnswer(entry: unknown): BusinessPartnerPortalDoubtReasonAnswer {
  if (
    !isRecord(entry) ||
    typeof entry.reasonIndex !== 'number' ||
    !Number.isInteger(entry.reasonIndex) ||
    typeof entry.answered !== 'boolean' ||
    !isListOfTexts(entry.evidence) ||
    typeof entry.explanation !== 'string'
  ) {
    throw new Error(
      `${MISMATCH}: a reason answer needs an integer reasonIndex, answered, a list of evidence texts and an explanation.`,
    );
  }

  return {
    reasonIndex: entry.reasonIndex,
    answered: entry.answered,
    evidence: entry.evidence,
    explanation: entry.explanation,
  };
}

function toLineTaxCorrection(entry: unknown): BusinessPartnerPortalLineTaxCorrection {
  if (
    !isRecord(entry) ||
    typeof entry.positionNumber !== 'number' ||
    !Number.isInteger(entry.positionNumber) ||
    !isNullableNumber(entry.from) ||
    !isNullableNumber(entry.to) ||
    !isListOfTexts(entry.evidence)
  ) {
    throw new Error(
      `${MISMATCH}: a line tax correction needs an integer positionNumber, from, to (numbers or null) and a list of evidence texts.`,
    );
  }

  return {
    positionNumber: entry.positionNumber,
    from: entry.from,
    to: entry.to,
    evidence: entry.evidence,
  };
}

const isNullableNumber = (value: unknown): value is number | null =>
  value === null || typeof value === 'number';

const ACTION_KINDS: readonly string[] = Object.values(
  BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_ACTION_KIND,
);
const OPERATORS: readonly string[] = Object.values(BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_OPERATOR);

const isActionKind = (value: unknown): value is BusinessPartnerPortalDoubtReviewActionKind =>
  typeof value === 'string' && ACTION_KINDS.includes(value);

const isOperator = (value: unknown): value is BusinessPartnerPortalDoubtReviewOperator =>
  typeof value === 'string' && OPERATORS.includes(value);

const isNullableText = (value: unknown): value is string | null =>
  value === null || typeof value === 'string';

function toAction(entry: unknown): BusinessPartnerPortalDoubtReviewAction {
  if (
    !isRecord(entry) ||
    typeof entry.field !== 'string' ||
    !isActionKind(entry.kind) ||
    !isNullableText(entry.from) ||
    !isNullableText(entry.to) ||
    !isListOfTexts(entry.evidence) ||
    typeof entry.explanation !== 'string' ||
    !isRecord(entry.operation) ||
    !isOperator(entry.operation.operator) ||
    !isListOfNumbers(entry.operation.operands) ||
    typeof entry.operation.result !== 'number'
  ) {
    throw new Error(
      `${MISMATCH}: an action needs a field, a known kind, from, to, a list of evidence texts, an explanation and an operation.`,
    );
  }

  return {
    field: entry.field,
    kind: entry.kind,
    from: entry.from,
    to: entry.to,
    evidence: entry.evidence,
    explanation: entry.explanation,
    operation: {
      operands: entry.operation.operands,
      operator: entry.operation.operator,
      result: entry.operation.result,
    },
  };
}

function isListOfNumbers(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item): item is number => typeof item === 'number');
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

function toTaxBreakdown(entry: unknown): BusinessPartnerPortalExtractionStepTwoAnswerTaxBreakdown {
  if (
    !isRecord(entry) ||
    typeof entry.breakdownNumber !== 'number' ||
    !Number.isInteger(entry.breakdownNumber) ||
    !Array.isArray(entry.fields)
  ) {
    throw new Error(
      `${MISMATCH}: a tax breakdown needs an integer breakdownNumber and a list of fields.`,
    );
  }

  return { breakdownNumber: entry.breakdownNumber, fields: entry.fields.map(toField) };
}

function isListOfTexts(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item): item is string => typeof item === 'string');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
