import { BusinessPartnerPortalInvoiceOcrUnrecoverableError } from '@app/business-partner-portal/shared/index.js';

import { businessPartnerPortalAnthropicMapStepOneAnswer } from './business-partner-portal-anthropic-map-step-one-answer.function.js';

const answer = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  classification: { isInvoice: true, needsReview: false, reviewReason: null },
  header: {
    supplierTaxId: 'ESB12345678',
    supplierName: 'Supplier SL',
    supplierAddress: {
      addressLine1: 'Calle Mayor 1',
      addressLine2: null,
      city: 'Madrid',
      postalCode: '28001',
      province: 'Madrid',
      country: 'Spain',
    },
    customerTaxId: 'ESA87654321',
    invoiceNumber: 'F-1',
    invoiceDate: '2026-10-01',
    dueDate: '2026-11-01',
    paymentTerms: '30 days',
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
  },
  lines: [
    { description: 'Flight', quantity: 1, unitPrice: 100, amount: 100, taxRate: 21 },
    { description: 'Commission', quantity: null, unitPrice: null, amount: -10, taxRate: null },
  ],
  taxBreakdown: [{ rate: 21, taxableAmount: 100, taxAmount: 21 }],
  extraFields: [],
  ...overrides,
});

const map = (json: unknown, requested: readonly string[] = []) =>
  businessPartnerPortalAnthropicMapStepOneAnswer(JSON.stringify(json), requested);

describe('businessPartnerPortalAnthropicMapStepOneAnswer', () => {
  it('maps the classification, header, lines and tax breakdown, keeping the values as read', () => {
    const result = map(answer());

    expect(result.classification).toEqual({
      isInvoice: true,
      needsReview: false,
      reviewReason: null,
    });
    expect(result.header.supplierTaxId).toBe('ESB12345678');
    expect(result.header.supplierAddress?.city).toBe('Madrid');
    expect(result.header.subtotal).toBe(100);
    expect(result.header.totalTax).toBe(21);
    expect(result.header.total).toBe(121);
    expect(result.lines).toHaveLength(2);
    expect(result.lines[1]).toEqual({
      description: 'Commission',
      quantity: null,
      unitPrice: null,
      amount: -10,
      taxRate: null,
    });
    expect(result.taxes).toEqual([{ rate: 21, taxableAmount: 100, taxAmount: 21 }]);
  });

  it('keeps a value the model did not read as null, never a default', () => {
    const base = answer() as { header: Record<string, unknown> };
    const result = map(answer({ header: { ...base.header, supplierTaxId: null, total: null } }));

    expect(result.header.supplierTaxId).toBeNull();
    expect(result.header.total).toBeNull();
    expect(result.header.invoiceNumber).toBe('F-1');
  });

  it('maps a missing supplier address to null as a whole', () => {
    const base = answer() as { header: Record<string, unknown> };
    const result = map(answer({ header: { ...base.header, supplierAddress: null } }));

    expect(result.header.supplierAddress).toBeNull();
    expect(result.header.supplierName).toBe('Supplier SL');
  });

  it('returns the parsed answer untouched as the reading', () => {
    const json = answer();

    expect(map(json).reading).toEqual(json);
  });

  it('keeps a requested extra field with content, drops the empty one and the unrequested one', () => {
    const result = map(
      answer({
        extraFields: [
          { name: 'agencyCode', value: 'MAD01' },
          { name: 'locator', value: null },
          { name: 'emptyText', value: '   ' },
          { name: 'unrequested', value: 'X' },
        ],
      }),
      ['agencyCode', 'locator', 'emptyText'],
    );

    expect(result.extraFields).toEqual([{ name: 'agencyCode', value: 'MAD01' }]);
  });

  it('reads an answer without the extra fields list as having none', () => {
    const json = answer();
    delete json.extraFields;

    expect(map(json).extraFields).toEqual([]);
  });

  it('carries the review request and its reason', () => {
    const result = map(
      answer({
        classification: {
          isInvoice: true,
          needsReview: true,
          reviewReason: 'Totals do not add up',
        },
      }),
    );

    expect(result.classification).toEqual({
      isInvoice: true,
      needsReview: true,
      reviewReason: 'Totals do not add up',
    });
  });

  it.each([
    ['text that is not JSON', 'not json'],
    ['an answer without lines', JSON.stringify({ ...answer(), lines: undefined })],
    [
      'a classification without isInvoice',
      JSON.stringify(answer({ classification: { needsReview: false } })),
    ],
    ['a text amount', JSON.stringify(answer({ lines: [{ amount: '10', description: 'x' }] }))],
  ])('rejects %s with a code retrying cannot fix', (_label, text) => {
    let thrown: unknown;
    try {
      businessPartnerPortalAnthropicMapStepOneAnswer(text, []);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(BusinessPartnerPortalInvoiceOcrUnrecoverableError);
    expect((thrown as BusinessPartnerPortalInvoiceOcrUnrecoverableError).code).toBe(
      'ANSWER_INVALID',
    );
  });
});
