// A text the document does not show is "", not null: the API rejects a schema with more than 16
// union-typed parameters, and the texts alone are 17. The answer mapper reads "" as null.
const TEXT = { type: 'string' };
const NUMBER_OR_NULL = { anyOf: [{ type: 'number' }, { type: 'null' }] };

const text = (description: string) => ({ ...TEXT, description });
const amount = (description: string) => ({ ...NUMBER_OR_NULL, description });

function objectOf(properties: Record<string, unknown>): Record<string, unknown> {
  return {
    type: 'object',
    additionalProperties: false,
    required: Object.keys(properties),
    properties,
  };
}

// The answer the model must return for step 1. A plain JSON schema, not a validator: the text that
// comes back is narrowed by the answer mapper with type guards. Structured output rejects
// `minimum` and friends, so nothing here constrains ranges. A global discount or commission is one
// more entry of `lines`, with a negative amount and its own tax rate (BR-BPP-SUPPLIER-DOCUMENT-041);
// the discount printed on a line goes in that line's own fields (BR-BPP-SUPPLIER-DOCUMENT-041).
export const BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_ANSWER_JSON_SCHEMA: Record<
  string,
  unknown
> = objectOf({
  classification: objectOf({
    isInvoice: { type: 'boolean', description: 'false when the document is not an invoice' },
    needsReview: {
      type: 'boolean',
      description:
        'true when the printed figures do not reconcile or a value cannot be determined with confidence',
    },
    reviewReason: text('Why a person should review it; "" when needsReview is false'),
  }),
  header: objectOf({
    supplierTaxId: text('Tax id of the legal issuer of the invoice, as printed'),
    supplierName: text('Legal name of the issuer'),
    supplierAddress: {
      anyOf: [
        objectOf({
          addressLine1: TEXT,
          addressLine2: TEXT,
          city: TEXT,
          postalCode: TEXT,
          province: TEXT,
          country: text('The country as printed; no code conversion'),
        }),
        { type: 'null' },
      ],
    },
    customerTaxId: text('Tax id of the customer the invoice is addressed to'),
    invoiceNumber: text('The invoice number as printed'),
    invoiceDate: text('YYYY-MM-DD'),
    dueDate: text('YYYY-MM-DD'),
    paymentTerms: TEXT,
    currencyCode: text('ISO 4217 code'),
    subtotal: amount(
      'Taxable base of the whole invoice, after any discount or commission and any advance or deposit that the last printed base deducts',
    ),
    totalTax: amount('Total tax of the invoice'),
    total: amount('Total of the invoice, after any discount or commission'),
  }),
  lines: {
    type: 'array',
    description:
      'One entry per distinct printed line, with printedCount, plus one entry (negative amount, with its tax rate) per global discount or commission',
    items: objectOf({
      description: text('As printed'),
      quantity: NUMBER_OR_NULL,
      unitPrice: {
        ...NUMBER_OR_NULL,
        description: 'Unit price before the discount of the line',
      },
      // Not nullable (0 when absent): a union would count against the limit of 16 of the API.
      discountAmount: {
        type: 'number',
        description:
          'Discount or commission of this line, as a positive number: the printed amount, or the amount a printed percentage takes off when only the percentage is printed; 0 when the line has none',
      },
      discountPercent: {
        type: 'number',
        description:
          'Discount percentage of this line, only when the invoice prints a percentage; otherwise 0',
      },
      amount: amount(
        'Net amount of the line, after its own discount; negative for a global discount or commission and for an advance or deposit that the last printed base deducts',
      ),
      taxRate: amount('Tax percentage of the line, such as 21'),
      printedCount: {
        type: 'integer',
        description: 'How many times this identical line is printed in the whole document',
      },
    }),
  },
  taxes: {
    type: 'array',
    description: 'One entry per row of the printed tax summary, including 0% and exempt rows',
    items: objectOf({
      kind: {
        type: 'string',
        enum: ['TAX', 'WITHHOLDING', 'EQUIVALENCE_SURCHARGE'],
        description:
          'TAX: VAT, IGIC or IPSI, also 0%, exempt and non-taxable rows. WITHHOLDING: a withholding such as IRPF. EQUIVALENCE_SURCHARGE: the recargo de equivalencia',
      },
      rate: NUMBER_OR_NULL,
      taxableAmount: NUMBER_OR_NULL,
      taxAmount: NUMBER_OR_NULL,
    }),
  },
  extraFields: {
    type: 'array',
    description: 'One entry per requested extra field',
    items: objectOf({
      name: { type: 'string', description: 'Exactly one of the requested field names' },
      value: text('As printed; "" when the document does not show it'),
    }),
  },
});
