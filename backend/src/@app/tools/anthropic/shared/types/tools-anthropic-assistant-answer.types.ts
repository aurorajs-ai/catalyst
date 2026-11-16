import { ASSISTANT_COVERAGE } from '@app/tools/assistant-usage/domain/index.js';

// The answer the model must return. It is a plain JSON schema, not a validator: what comes back is
// narrowed by the answer parser with type guards.
const FIELD_VALUE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['field', 'value'],
  properties: {
    field: { type: 'string', description: 'Name of a field, as listed' },
    value: {
      type: 'string',
      description: "One of the listed option values; 'true' or 'false' for a boolean",
    },
  },
};

export const TOOLS_ANTHROPIC_ASSISTANT_ANSWER_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['answer', 'coverage', 'citedSectionIds', 'chosenActions', 'formWrites', 'focusFields'],
  properties: {
    answer: { type: 'string', description: 'The answer to the user, in the requested language' },
    coverage: {
      type: 'string',
      enum: Object.values(ASSISTANT_COVERAGE),
      description:
        'ANSWERED when the sections or the screen block answer the question, PARTIAL when they answer part of it, NOT_FOUND when they do not',
    },
    citedSectionIds: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Ids of the sections the answer is based on; empty for NOT_FOUND and when the answer comes only from the screen block',
    },
    chosenActions: {
      type: 'array',
      description: 'The offered actions that help the user; empty when none helps',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['actionId', 'prefill'],
        properties: {
          actionId: { type: 'string', description: 'Id of an offered action' },
          prefill: {
            type: 'array',
            items: FIELD_VALUE_SCHEMA,
            description: 'Values for the prefill fields listed on that action; empty when none',
          },
        },
      },
    },
    formWrites: {
      type: 'array',
      items: FIELD_VALUE_SCHEMA,
      description: 'Fields of the open form to write because the user asked in this question',
    },
    focusFields: {
      type: 'array',
      items: { type: 'string' },
      description: 'Names of the form fields the answer explains, most relevant first',
    },
  },
};
