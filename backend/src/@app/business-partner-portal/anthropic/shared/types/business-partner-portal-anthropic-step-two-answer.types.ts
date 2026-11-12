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

const TEXT_OR_NUMBER_OR_NULL = {
  anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'null' }],
};

const RECONCILED_VALUES = [
  'supplierInvoiceNumber',
  'invoiceDate',
  'supplierTin',
  'currencyCode',
  'subtotal',
  'taxAmount',
  'totalAmount',
];

// The reconciliation of a doubtful invoice: every step is an action with the literal fragments of
// the document that justify it and the arithmetic the code will check before applying it.
const RECONCILIATION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['actions', 'reconciled', 'humanReviewReason', 'values'],
  properties: {
    actions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['field', 'kind', 'from', 'to', 'operation', 'evidence', 'explanation'],
        properties: {
          field: { type: 'string', description: 'The field the action is about' },
          kind: { type: 'string', enum: ['confirm', 'correct', 'discard', 'reclassify'] },
          from: TEXT_OR_NUMBER_OR_NULL,
          to: TEXT_OR_NUMBER_OR_NULL,
          operation: {
            anyOf: [
              {
                type: 'object',
                additionalProperties: false,
                required: ['operands', 'operator', 'result'],
                properties: {
                  operands: { type: 'array', items: { type: 'number' } },
                  operator: { type: 'string', enum: ['add', 'subtract', 'none'] },
                  result: { type: 'number' },
                },
              },
              { type: 'null' },
            ],
            description:
              'The arithmetic that gives `to` from printed figures; null when the action is not about an amount',
          },
          evidence: {
            type: 'array',
            items: { type: 'string' },
            description: 'Literal fragments of the document that justify the action',
          },
          explanation: { type: 'string', description: 'One sentence' },
        },
      },
    },
    reconciled: { type: 'boolean' },
    humanReviewReason: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    values: {
      type: 'object',
      additionalProperties: false,
      required: RECONCILED_VALUES,
      properties: Object.fromEntries(
        RECONCILED_VALUES.map((field) => [field, TEXT_OR_NUMBER_OR_NULL]),
      ),
      description: 'The reconciled value of each field',
    },
  },
};

// The answer the model must return. It is a plain JSON schema, not a validator: what comes back
// is narrowed by the answer mapper with type guards. Structured output rejects `minimum` and
// friends, so nothing here constrains ranges.
function buildAnswerSchema(isReconciliationRequested: boolean): Record<string, unknown> {
  const properties: Record<string, unknown> = {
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
  };

  if (isReconciliationRequested) {
    properties.reconciliation = RECONCILIATION_SCHEMA;
  }

  return {
    type: 'object',
    additionalProperties: false,
    required: Object.keys(properties),
    properties,
  };
}

/** The answer of a request without reconciliation. */
export const BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA =
  buildAnswerSchema(false);

/** The answer schema of a request: with the reconciliation block only when it is requested. */
export function businessPartnerPortalAnthropicStepTwoAnswerJsonSchema(
  isReconciliationRequested: boolean,
): Record<string, unknown> {
  return buildAnswerSchema(isReconciliationRequested);
}
