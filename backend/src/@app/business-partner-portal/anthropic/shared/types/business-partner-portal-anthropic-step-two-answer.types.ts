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

const LINES_ARRAY = {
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
};

// The values the review changes are always printed or computed figures and texts: a plain text,
// never a list or null (a smaller grammar than FIELD_ARRAY, which the API compiles per use).
const REVIEW_FIELD_ARRAY = {
  type: 'array',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['code', 'value'],
    properties: {
      code: { type: 'string' },
      value: { type: 'string', description: 'The value after the review, as text' },
    },
  },
};

// Flat on purpose: one entry per changed value, with the number of its line or row beside the
// code. The answer mapper groups them back by number. Nested lists cost the grammar far more.
const REVIEW_LINE_VALUES = {
  type: 'array',
  description: 'One entry per value of a listed position that changes',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['positionNumber', 'code', 'value'],
    properties: {
      positionNumber: { type: 'integer', description: 'The positionNumber of a listed line' },
      code: { type: 'string' },
      value: { type: 'string', description: 'The value after the review, as text' },
    },
  },
};

const REVIEW_TAX_BREAKDOWN_VALUES = {
  type: 'array',
  description:
    'One entry per value of a tax breakdown row of the first reading that changes: breakdownNumber counts from 1 in the order of taxBreakdowns of the first reading; code is percentage, base or amount',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['breakdownNumber', 'code', 'value'],
    properties: {
      breakdownNumber: { type: 'integer', description: 'The number of an existing row' },
      code: { type: 'string' },
      value: { type: 'string', description: 'The value after the review, as text' },
    },
  },
};

// What the model did to each value of the first reading. `operation` makes every figure it
// produces checkable by code; the evidence is a list of literal fragments, never joined with
// separators, because the reviewer looks each one up in the document.
const REVIEW_ACTION = {
  type: 'object',
  additionalProperties: false,
  required: ['field', 'kind', 'from', 'to', 'evidence', 'explanation', 'operation'],
  properties: {
    field: {
      type: 'string',
      description:
        'A header field by its code; a line field as lines[N].code (N is the positionNumber); a tax breakdown field as taxBreakdowns[N].code (N is the row number)',
    },
    kind: { type: 'string', enum: ['confirm', 'correct', 'discard', 'reclassify'] },
    from: { type: 'string', description: 'The value of the first reading; empty when none' },
    to: { type: 'string', description: 'The value after the action; empty when discarded' },
    evidence: {
      type: 'array',
      description: 'Literal fragments of the document that justify the action, one per item',
      items: { type: 'string' },
    },
    explanation: { type: 'string', description: 'One sentence explaining the action' },
    operation: {
      type: 'object',
      additionalProperties: false,
      required: ['operands', 'operator', 'result'],
      properties: {
        operands: { type: 'array', items: { type: 'number' } },
        operator: {
          type: 'string',
          enum: ['add', 'subtract', 'none'],
          description:
            'add: the operands sum to the result. subtract: the first operand minus the rest equals the result. none: exactly one operand, the figure copied as printed, equal to the result',
        },
        result: {
          type: 'number',
          description:
            'The result of the operation: the numeric value this action sets in review.fields, or the printed figure for none',
        },
      },
    },
  },
};

// One answer per reason of the request. `answered` is false when the document does not settle the
// reason: the code then keeps the invoice for a person with that reason in view.
const REASON_ANSWER = {
  type: 'object',
  additionalProperties: false,
  required: ['reasonIndex', 'answered', 'explanation'],
  properties: {
    reasonIndex: {
      type: 'integer',
      description: 'The position of the reason in the list given, counted from 0',
    },
    answered: {
      type: 'boolean',
      description: 'True only when the document settles the reason; false otherwise',
    },
    explanation: {
      type: 'string',
      description:
        'One sentence with the answer to the reason, quoting the literal fragments of the document that settle it',
    },
  },
};

// A proposal, never an order: the code validates the whole set against the tax catalog of the
// supplier country and the printed tax summary, and applies all of it or none of it.
const LINE_TAX_CORRECTION = {
  type: 'object',
  additionalProperties: false,
  required: ['positionNumber', 'to', 'evidence'],
  properties: {
    positionNumber: { type: 'integer', description: 'The positionNumber of a listed line' },
    to: {
      type: ['number', 'null'],
      description:
        'The tax percentage the line must carry, one of the catalog percentages; null when the line carries no tax',
    },
    evidence: {
      type: 'string',
      description: 'Literal fragments of the document that justify the tax of the line',
    },
  },
};

// A proposal, never an order: the code validates the whole set against the header totals and
// removes all of it or none of it.
const REMOVED_TAX_BREAKDOWN = {
  type: 'object',
  additionalProperties: false,
  required: ['breakdownNumber', 'evidence'],
  properties: {
    breakdownNumber: { type: 'integer', description: 'The number of a row of taxBreakdowns' },
    evidence: {
      type: 'string',
      description: 'Literal fragments of the document showing the row is not a tax',
    },
  },
};

const REVIEW_OBJECT = {
  type: 'object',
  additionalProperties: false,
  required: [
    'fields',
    'actions',
    'reconciled',
    'humanReviewReason',
    'reasonAnswers',
    'lineTaxCorrections',
    'removedTaxBreakdowns',
  ],
  properties: {
    fields: {
      type: 'object',
      additionalProperties: false,
      required: ['header', 'lines', 'taxBreakdowns'],
      description: 'The values after the review, only for fields that exist, never new ones',
      properties: {
        header: {
          ...REVIEW_FIELD_ARRAY,
          description: 'One entry per header field the review sets',
        },
        lines: REVIEW_LINE_VALUES,
        taxBreakdowns: REVIEW_TAX_BREAKDOWN_VALUES,
      },
    },
    actions: { type: 'array', items: REVIEW_ACTION },
    reconciled: { type: 'boolean' },
    humanReviewReason: {
      type: 'string',
      description: 'What is missing when reconciled is false, otherwise empty',
    },
    reasonAnswers: {
      type: 'array',
      description: 'One entry per reason of the doubt, by its position in the list given',
      items: REASON_ANSWER,
    },
    lineTaxCorrections: {
      type: 'array',
      description:
        'The lines whose tax percentage must change; empty when none does or when no catalog percentages were given',
      items: LINE_TAX_CORRECTION,
    },
    removedTaxBreakdowns: {
      type: 'array',
      description:
        'The rows of taxBreakdowns that are not a tax; empty when none is. Never a row that is a real tax',
      items: REMOVED_TAX_BREAKDOWN,
    },
  },
};

// The answer of a call that asks no doubt review: only the profile fields. Strict structured
// output compiles the schema into a grammar and the API rejects one that is too large (400), so
// the review part (actions, reason answers, tax corrections) travels only when a review is asked.
export const BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROFILE_ANSWER_JSON_SCHEMA: Record<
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
    lines: LINES_ARRAY,
  },
};

// The answer the model must return when a doubt review is asked. It is a plain JSON schema, not a validator: what comes back
// is narrowed by the answer mapper with type guards. Structured output rejects `minimum` and
// friends, so nothing here constrains ranges.
export const BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA: Record<
  string,
  unknown
> = {
  type: 'object',
  additionalProperties: false,
  required: ['header', 'lines', 'review'],
  properties: {
    header: {
      ...FIELD_ARRAY,
      description: 'One entry per requested HEADER field',
    },
    lines: LINES_ARRAY,
    review: { ...REVIEW_OBJECT, description: 'The doubt review that was asked' },
  },
};
