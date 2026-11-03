import {
  ASSISTANT_COVERAGE,
  type AssistantCoverage,
  type ToolsAssistantModelOutput,
} from '@app/tools/assistant-usage/domain/index.js';

const MISMATCH = 'The Anthropic answer does not match the expected shape';

/**
 * Narrows the text the model returned to the port's answer, without the usage (the adapter adds
 * it). The text crosses the trust boundary, so every level is checked with a type guard and nothing
 * is cast (HR-ACL-001). A coverage outside the three values is a failure, never a default.
 */
export function toolsAnthropicParseAssistantAnswer(
  text: string,
): Omit<ToolsAssistantModelOutput, 'usage'> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('The Anthropic answer is not valid JSON.');
  }

  if (!isRecord(json)) {
    throw new Error(`${MISMATCH}: an object is expected.`);
  }

  if (typeof json.answer !== 'string' || json.answer.length === 0) {
    throw new Error(`${MISMATCH}: answer must be a non-empty text.`);
  }

  if (!isCoverage(json.coverage)) {
    throw new Error(
      'The Anthropic answer carries a coverage outside ANSWERED, PARTIAL, NOT_FOUND.',
    );
  }

  if (!isListOfTexts(json.citedSectionIds)) {
    throw new Error(`${MISMATCH}: citedSectionIds must be a list of texts.`);
  }

  if (!isListOfTexts(json.chosenActionIds)) {
    throw new Error(`${MISMATCH}: chosenActionIds must be a list of texts.`);
  }

  return {
    answer: json.answer,
    coverage: json.coverage,
    citedSectionIds: json.citedSectionIds,
    chosenActions: json.chosenActionIds.map((actionId) => ({ actionId })),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isListOfTexts(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isCoverage(value: unknown): value is AssistantCoverage {
  return Object.values<unknown>(ASSISTANT_COVERAGE).includes(value);
}
