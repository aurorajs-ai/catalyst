const TEXT_OR_NULL = { anyOf: [{ type: 'string' }, { type: 'null' }] };
// `format: 'date'` is supported by structured output: the model cannot answer another date format.
const DATE_OR_NULL = { anyOf: [{ type: 'string', format: 'date' }, { type: 'null' }] };
const NUMBER_OR_NULL = { anyOf: [{ type: 'number' }, { type: 'null' }] };

const SUPPLIER_ADDRESS = {
  anyOf: [
    {
      type: 'object',
      additionalProperties: false,
      required: ['addressLine1', 'addressLine2', 'city', 'postalCode', 'province', 'country'],
      properties: {
        addressLine1: TEXT_OR_NULL,
        addressLine2: TEXT_OR_NULL,
        city: TEXT_OR_NULL,
        postalCode: TEXT_OR_NULL,
        province: TEXT_OR_NULL,
        country: {
          ...TEXT_OR_NULL,
          description: 'The country as printed, not converted to a code',
        },
      },
    },
    { type: 'null' },
  ],
};

const HEADER_PROPERTIES = {
  supplierTaxId: TEXT_OR_NULL,
  supplierName: TEXT_OR_NULL,
  supplierAddress: SUPPLIER_ADDRESS,
  customerTaxId: TEXT_OR_NULL,
  invoiceNumber: TEXT_OR_NULL,
  invoiceDate: DATE_OR_NULL,
  dueDate: DATE_OR_NULL,
  paymentTerms: TEXT_OR_NULL,
  currencyCode: { ...TEXT_OR_NULL, description: 'ISO 4217 code' },
  subtotal: { ...NUMBER_OR_NULL, description: 'Sum of the taxable bases of taxBreakdown' },
  totalTax: { ...NUMBER_OR_NULL, description: 'Sum of the tax amounts of taxBreakdown' },
  total: {
    ...NUMBER_OR_NULL,
    description: 'What the invoice charges after any discount or commission',
  },
};

/**
 * The answer the model must return in step 1. A plain JSON schema, not a validator: what comes back
 * is narrowed by the answer mapper with type guards. Structured output rejects `minimum` and
 * friends, so nothing here constrains ranges. The extra fields are part of the schema only when some
 * name is requested, restricted to those names.
 */
export function businessPartnerPortalAnthropicStepOneAnswerJsonSchema(
  extraFieldNames: readonly string[],
): Record<string, unknown> {
  const properties: Record<string, unknown> = {
    classification: {
      type: 'object',
      additionalProperties: false,
      required: ['isInvoice', 'needsReview', 'reviewReason'],
      properties: {
        isInvoice: { type: 'boolean' },
        needsReview: { type: 'boolean' },
        reviewReason: TEXT_OR_NULL,
      },
    },
    header: {
      type: 'object',
      additionalProperties: false,
      required: Object.keys(HEADER_PROPERTIES),
      properties: HEADER_PROPERTIES,
    },
    lines: {
      type: 'array',
      description:
        'One entry per charged line; a deducted discount or commission is a negative line',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['description', 'quantity', 'unitPrice', 'amount', 'taxRate'],
        properties: {
          description: TEXT_OR_NULL,
          quantity: NUMBER_OR_NULL,
          unitPrice: NUMBER_OR_NULL,
          amount: NUMBER_OR_NULL,
          taxRate: { ...NUMBER_OR_NULL, description: 'Percentage as a plain number, 21 for 21%' },
        },
      },
    },
    taxBreakdown: {
      type: 'array',
      description:
        'One entry per tax rate of the tax summary, including 0%, exempt and non-taxable rows',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['rate', 'taxableAmount', 'taxAmount'],
        properties: {
          rate: { ...NUMBER_OR_NULL, description: 'Percentage as a plain number, 21 for 21%' },
          taxableAmount: NUMBER_OR_NULL,
          taxAmount: NUMBER_OR_NULL,
        },
      },
    },
  };

  if (extraFieldNames.length > 0) {
    properties.extraFields = {
      type: 'array',
      description: 'One entry per requested extra field the document shows',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'value'],
        properties: {
          name: { type: 'string', enum: [...extraFieldNames] },
          value: TEXT_OR_NULL,
        },
      },
    };
  }

  return {
    type: 'object',
    additionalProperties: false,
    required: Object.keys(properties),
    properties,
  };
}
