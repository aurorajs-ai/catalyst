import { toolsAnthropicParseAssistantAnswer } from './tools-anthropic-parse-assistant-answer.function.js';

const answer = (overrides: Record<string, unknown> = {}): string =>
  JSON.stringify({
    answer: 'Open the invoices screen.',
    coverage: 'ANSWERED',
    citedSectionIds: ['s-1'],
    chosenActionIds: ['a-1'],
    ...overrides,
  });

describe('toolsAnthropicParseAssistantAnswer', () => {
  it('maps a valid answer, naming each chosen action by its id', () => {
    expect(toolsAnthropicParseAssistantAnswer(answer())).toEqual({
      answer: 'Open the invoices screen.',
      coverage: 'ANSWERED',
      citedSectionIds: ['s-1'],
      chosenActions: [{ actionId: 'a-1' }],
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
    ['chosen actions that are not a list', { chosenActionIds: 'a-1' }],
    ['a chosen action that is not text', { chosenActionIds: [null] }],
  ])('rejects %s', (_name, overrides) => {
    expect(() => toolsAnthropicParseAssistantAnswer(answer(overrides))).toThrow(
      /does not match the expected shape/,
    );
  });
});
