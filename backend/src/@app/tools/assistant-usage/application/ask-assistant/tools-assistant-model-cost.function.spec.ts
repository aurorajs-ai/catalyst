import { describe, expect, it } from 'vitest';
import { toolsAssistantEstimateModelCost } from './tools-assistant-model-cost.function.js';

const TABLE = {
  'claude-haiku-5-5': { hosting: 'HOSTED', inputPricePerMTok: 0.1, outputPricePerMTok: 0.5 },
  'google/gemma-4-e4b': { hosting: 'SELF_HOSTED', inputPricePerMTok: 0, outputPricePerMTok: 0 },
};

describe('toolsAssistantEstimateModelCost', () => {
  it('prices input and output tokens per million with the table entry of the model', () => {
    expect(
      toolsAssistantEstimateModelCost(TABLE, 'claude-haiku-5-5', {
        inputTokens: 2_000_000,
        outputTokens: 1_000_000,
      }),
    ).toEqual({ hosting: 'HOSTED', estimatedCost: 0.7 });
  });

  it('keeps the precision of a tiny cost', () => {
    const { estimatedCost } = toolsAssistantEstimateModelCost(TABLE, 'claude-haiku-5-5', {
      inputTokens: 3574,
      outputTokens: 64,
    });

    expect(estimatedCost).toBeCloseTo(0.0003574 + 0.000032, 10);
  });

  it('gives cost 0, not null, to a listed model priced at 0', () => {
    expect(
      toolsAssistantEstimateModelCost(TABLE, 'google/gemma-4-e4b', {
        inputTokens: 5000,
        outputTokens: 100,
      }),
    ).toEqual({ hosting: 'SELF_HOSTED', estimatedCost: 0 });
  });

  it('leaves hosting and cost null, never 0, for a model absent from the table', () => {
    expect(
      toolsAssistantEstimateModelCost(TABLE, 'unknown/model', {
        inputTokens: 5000,
        outputTokens: 100,
      }),
    ).toEqual({ hosting: null, estimatedCost: null });
  });

  it.each([null, undefined, 2000, 'text', [], {}])(
    'treats an unusable table (%j) as every model absent',
    (table) => {
      expect(
        toolsAssistantEstimateModelCost(table, 'claude-haiku-5-5', {
          inputTokens: 10,
          outputTokens: 10,
        }),
      ).toEqual({ hosting: null, estimatedCost: null });
    },
  );

  it.each([
    { hosting: 'CLOUD', inputPricePerMTok: 1, outputPricePerMTok: 1 },
    { hosting: 'HOSTED', inputPricePerMTok: '1', outputPricePerMTok: 1 },
    { hosting: 'HOSTED', inputPricePerMTok: 1 },
  ])('treats a malformed entry (%j) as absent', (entry) => {
    expect(
      toolsAssistantEstimateModelCost({ m: entry }, 'm', { inputTokens: 10, outputTokens: 10 }),
    ).toEqual({ hosting: null, estimatedCost: null });
  });

  it('does not match inherited object keys as models', () => {
    expect(
      toolsAssistantEstimateModelCost(TABLE, 'constructor', { inputTokens: 1, outputTokens: 1 }),
    ).toEqual({ hosting: null, estimatedCost: null });
  });
});
