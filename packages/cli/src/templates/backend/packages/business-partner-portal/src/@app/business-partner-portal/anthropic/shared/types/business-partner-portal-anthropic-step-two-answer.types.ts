// A text, or a list of texts for a MULTISELECT field, or null when the document does not show it.
const TEXT_LIST_OR_NULL = {
  anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }, { type: 'null' }],
};

const FIELD_ARRAY = {
  type: 'array',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['code', 'value'],
    properties: {
      code: { type: 'string', description: 'Exactly one of the requested field codes' },
      value: {
        ...TEXT_LIST_OR_NULL,
        description:
          'A text as printed in the document; a number, a date or a boolean in the answer format of its field; a list of option codes for a field that asks for a list; null when the document does not show it',
      },
    },
  },
};

// The answer the model must return. It is a plain JSON schema, not a validator: what comes back
// is narrowed by the answer mapper with type guards. Structured output rejects `minimum` and
// friends, so nothing here constrains ranges.
export const BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA: Record<
  string,
  unknown
> = {
  type: 'object',
  additionalProperties: false,
  required: ['header', 'lines'],
  properties: {
    header: {
      ...FIELD_ARRAY,
      description: 'One entry per requested HEADER field',
    },
    lines: {
      type: 'array',
      description:
        'One entry per listed position, with one field entry per requested LINE field of that position',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['positionNumber', 'fields'],
        properties: {
          positionNumber: { type: 'integer', description: 'The positionNumber of a listed line' },
          fields: FIELD_ARRAY,
        },
      },
    },
  },
};
