import { toolsAssistantParseModelAnswer } from './tools-assistant-parse-model-answer.function.js';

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

describe('toolsAssistantParseModelAnswer', () => {
  it('maps a valid answer: chosen actions with their prefill, form writes and focus fields', () => {
    expect(toolsAssistantParseModelAnswer(answer())).toEqual({
      answer: 'Open the invoices screen.',
      coverage: 'ANSWERED',
      citedSectionIds: ['s-1'],
      chosenActions: [{ actionId: 'a-1', prefill: [{ field: 'priority', value: 'EXPRESS' }] }],
      formWrites: [{ field: 'isUrgent', value: 'true' }],
      focusFields: ['priority'],
    });
  });

  it.each(['ANSWERED', 'PARTIAL', 'NOT_FOUND'])('accepts the coverage %s', (coverage) => {
    expect(toolsAssistantParseModelAnswer(answer({ coverage })).coverage).toBe(coverage);
  });

  it('rejects a coverage outside the three values', () => {
    expect(() => toolsAssistantParseModelAnswer(answer({ coverage: 'MAYBE' }))).toThrow(/coverage/);
    expect(() => toolsAssistantParseModelAnswer(answer({ coverage: 'answered' }))).toThrow(
      /coverage/,
    );
  });

  it('rejects text that is not JSON', () => {
    expect(() => toolsAssistantParseModelAnswer('not json')).toThrow(/not valid JSON/);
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
    expect(() => toolsAssistantParseModelAnswer(answer(overrides))).toThrow(
      /does not match the expected shape/,
    );
  });
});

describe('toolsAssistantParseModelAnswer error messages', () => {
  it.each([
    ['text that is not JSON', 'not json'],
    ['a coverage outside the three values', answer({ coverage: 'MAYBE' })],
    ['a shape mismatch', answer({ answer: '' })],
  ])('does not name a provider for %s', (_name, text) => {
    expect(() => toolsAssistantParseModelAnswer(text)).toThrow(/^(?!.*Anthropic)/);
  });
});
