import { toolsAnthropicParseAssistantAnswer } from './tools-anthropic-parse-assistant-answer.function.js';

const answer = (overrides: Record<string, unknown> = {}): string =>
  JSON.stringify({
    answer: 'Open the invoices screen.',
    coverage: 'ANSWERED',
    citedSectionIds: ['s-1'],
    chosenActions: [{ actionId: 'a-1', prefill: [{ field: 'priority', value: 'EXPRESS' }] }],
    formWrites: [{ field: 'isUrgent', value: 'true' }],
    focusFields: ['priority'],
    ...overrides,
  });

describe('toolsAnthropicParseAssistantAnswer', () => {
  it('maps a valid answer: chosen actions with their prefill, form writes and focus fields', () => {
    expect(toolsAnthropicParseAssistantAnswer(answer())).toEqual({
      answer: 'Open the invoices screen.',
      coverage: 'ANSWERED',
      citedSectionIds: ['s-1'],
      chosenActions: [{ actionId: 'a-1', prefill: [{ field: 'priority', value: 'EXPRESS' }] }],
      formWrites: [{ field: 'isUrgent', value: 'true' }],
      focusFields: ['priority'],
    });
  });

  it.each(['ANSWERED', 'PARTIAL', 'NOT_FOUND'])('accepts the coverage %s', (coverage) => {
    expect(toolsAnthropicParseAssistantAnswer(answer({ coverage })).coverage).toBe(coverage);
  });

  it('rejects a coverage outside the three values', () => {
    expect(() => toolsAnthropicParseAssistantAnswer(answer({ coverage: 'MAYBE' }))).toThrow(
      /coverage/,
    );
    expect(() => toolsAnthropicParseAssistantAnswer(answer({ coverage: 'answered' }))).toThrow(
      /coverage/,
    );
  });

  it('rejects text that is not JSON', () => {
    expect(() => toolsAnthropicParseAssistantAnswer('not json')).toThrow(/not valid JSON/);
  });

  it.each([
    ['a missing answer', { answer: undefined }],
    ['an empty answer', { answer: '' }],
    ['cited ids that are not a list', { citedSectionIds: 's-1' }],
    ['a cited id that is not text', { citedSectionIds: [1] }],
    ['chosen actions that are not a list', { chosenActions: 'a-1' }],
    ['a chosen action that is not an object', { chosenActions: ['a-1'] }],
    ['a chosen action without an id', { chosenActions: [{ prefill: [] }] }],
    ['a chosen action without a prefill list', { chosenActions: [{ actionId: 'a-1' }] }],
    [
      'a prefill value that is not text',
      { chosenActions: [{ actionId: 'a-1', prefill: [{ field: 'p', value: true }] }] },
    ],
    ['form writes that are not a list', { formWrites: 'x' }],
    ['a form write without a value', { formWrites: [{ field: 'p' }] }],
    ['a form write with a numeric value', { formWrites: [{ field: 'p', value: 1 }] }],
    ['focus fields that are not a list', { focusFields: 'p' }],
    ['a focus field that is not text', { focusFields: [1] }],
  ])('rejects %s', (_name, overrides) => {
    expect(() => toolsAnthropicParseAssistantAnswer(answer(overrides))).toThrow(
      /does not match the expected shape/,
    );
  });
});
