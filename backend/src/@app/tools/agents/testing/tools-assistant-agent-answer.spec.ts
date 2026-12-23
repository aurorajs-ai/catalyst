import { toolsBuildAgentOutputSchema } from '@app/tools/agent/shared/functions/tools-build-agent-output-schema.function.js';
import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/index.js';

describe('the answer of the assistant agent, version 1.0', () => {
  const { required, properties } = toolsBuildAgentOutputSchema(
    TOOLS_ASSISTANT_AGENT.outputSchema,
    TOOLS_ASSISTANT_AGENT.content.descriptions,
  ) as {
    required: string[];
    properties: Record<string, { description: string; enum?: string[] }>;
  };

  it('requires every key of the answer, the text first', () => {
    expect(required).toEqual([
      'answer',
      'coverage',
      'citedSectionIds',
      'chosenActions',
      'formWrites',
      'focusFields',
    ]);
    expect(Object.keys(properties)).toEqual(required);
  });

  it('limits coverage to the three values', () => {
    expect(properties.coverage.enum).toEqual(['ANSWERED', 'PARTIAL', 'NOT_FOUND']);
  });

  it('describes coverage and citations so an answer from the screen block alone is ANSWERED', () => {
    expect(properties.coverage.description).toMatch(/screen block/i);
    expect(properties.citedSectionIds.description).toMatch(/only from the screen block/i);
  });
});
