import { TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA } from './tools-assistant-answer.types.js';

describe('TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA', () => {
  const { required, properties } = TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA as {
    required: string[];
    properties: Record<string, { description: string; enum?: string[] }>;
  };

  it('requires every key of the answer', () => {
    expect(required).toEqual([
      'answer',
      'coverage',
      'citedSectionIds',
      'chosenActions',
      'formWrites',
      'focusFields',
    ]);
  });

  it('limits coverage to the three values', () => {
    expect(properties.coverage.enum).toEqual(['ANSWERED', 'PARTIAL', 'NOT_FOUND']);
  });

  it('describes coverage and citations so an answer from the screen block alone is ANSWERED', () => {
    expect(properties.coverage.description).toMatch(/screen block/i);
    expect(properties.citedSectionIds.description).toMatch(/only from the screen block/i);
  });
});
