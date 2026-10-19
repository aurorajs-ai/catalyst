import type {
  BusinessPartnerPortalExtractionStepTwoAnswer,
  BusinessPartnerPortalExtractionStepTwoAnswerField,
  BusinessPartnerPortalExtractionStepTwoAnswerLine,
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
  };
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
