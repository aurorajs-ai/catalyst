import { ASSISTANT_COVERAGE } from '@app/tools/assistant-usage/domain/index.js';

// The answer the model must return. It is a plain JSON schema, not a validator: what comes back is
// narrowed by the answer parser with type guards.
export const TOOLS_ANTHROPIC_ASSISTANT_ANSWER_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['answer', 'coverage', 'citedSectionIds', 'chosenActionIds'],
  properties: {
    answer: { type: 'string', description: 'The answer to the user, in the requested language' },
    coverage: {
      type: 'string',
      enum: Object.values(ASSISTANT_COVERAGE),
      description:
        'ANSWERED when the sections answer the question, PARTIAL when they answer part of it, NOT_FOUND when they do not',
    },
    citedSectionIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Ids of the sections the answer is based on; empty for NOT_FOUND',
    },
    chosenActionIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Ids of the offered actions that help the user; empty when none helps',
    },
  },
};
