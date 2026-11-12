import { businessPartnerPortalAssessExtractionDoubt } from './business-partner-portal-assess-extraction-doubt.function.js';

type Input = Parameters<typeof businessPartnerPortalAssessExtractionDoubt>[0];

const reading = (overrides: {
  needsReview?: boolean;
  reviewReason?: string | null;
  header?: Partial<Input['header']>;
  taxes?: Input['taxes'];
}): Input => ({
  classification: {
    isInvoice: true,
    needsReview: overrides.needsReview ?? false,
    reviewReason: overrides.reviewReason ?? null,
  },
  header: {
    invoiceNumber: 'F-1',
    invoiceDate: '2026-01-31',
    subtotal: 100,
    totalTax: 21,
    total: 121,
    ...overrides.header,
  },
  taxes: overrides.taxes ?? [{ kind: 'TAX', taxableAmount: 100 }],
});

describe('businessPartnerPortalAssessExtractionDoubt', () => {
  it('is not doubtful when everything is read and the figures add up', () => {
    expect(businessPartnerPortalAssessExtractionDoubt(reading({}))).toEqual({
      isDoubtful: false,
      reasons: [],
    });
  });

  it('is doubtful when the model asks for review, keeping its explanation', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({ needsReview: true, reviewReason: 'The total is smudged' }),
    );

    expect(result.isDoubtful).toBe(true);
    expect(result.reasons).toEqual([
      { code: 'MODEL_NEEDS_REVIEW', reviewReason: 'The total is smudged' },
    ]);
  });

  it.each([
    ['supplierInvoiceNumber', { invoiceNumber: null }],
    ['supplierInvoiceNumber', { invoiceNumber: '   ' }],
    ['invoiceDate', { invoiceDate: null }],
    ['totalAmount', { total: null }],
  ] as const)('reports the missing key field %s', (field, header) => {
    const result = businessPartnerPortalAssessExtractionDoubt(reading({ header }));

    expect(result.isDoubtful).toBe(true);
    expect(result.reasons).toContainEqual({ code: 'KEY_FIELD_MISSING', field });
  });

  it('does not compare the totals when the total is missing', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(reading({ header: { total: null } }));

    expect(result.reasons.map((reason) => reason.code)).toEqual(['KEY_FIELD_MISSING']);
  });

  it('is doubtful with a difference of 0.011', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({ header: { total: 121.011 } }),
    );

    expect(result.reasons).toEqual([
      { code: 'TOTALS_MISMATCH', taxBase: 100, taxAmount: 21, total: 121.011 },
    ]);
  });

  it('is not doubtful with a difference of exactly 0.01, whatever the binary noise', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({ header: { subtotal: 100, totalTax: 21, total: 121.01 } }),
    );

    expect(result).toEqual({ isDoubtful: false, reasons: [] });
  });

  it('adds up the taxable amount of every breakdown row as the base', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({
        header: { subtotal: 999, totalTax: 21, total: 121 },
        taxes: [
          { kind: 'TAX', taxableAmount: 60 },
          { kind: 'TAX', taxableAmount: 40 },
        ],
      }),
    );

    expect(result.isDoubtful).toBe(false);
  });

  it('falls back to the read subtotal when no breakdown row has a base', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({ taxes: [{ kind: 'TAX', taxableAmount: null }] }),
    );

    expect(result.isDoubtful).toBe(false);
  });

  it('falls back to the read subtotal when there is no breakdown', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(reading({ taxes: [] }));

    expect(result.isDoubtful).toBe(false);
  });

  it('does not count the base repeated by an IRPF withholding row: base 1000, VAT 210, IRPF -150, total 1060', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({
        header: { subtotal: 1000, totalTax: 60, total: 1060 },
        taxes: [
          { kind: 'TAX', taxableAmount: 1000 },
          { kind: 'WITHHOLDING', taxableAmount: 1000 },
        ],
      }),
    );

    expect(result).toEqual({ isDoubtful: false, reasons: [] });
  });

  it('does not count the base repeated by an equivalence surcharge row', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({
        header: { subtotal: 1000, totalTax: 262, total: 1262 },
        taxes: [
          { kind: 'TAX', taxableAmount: 1000 },
          { kind: 'EQUIVALENCE_SURCHARGE', taxableAmount: 1000 },
        ],
      }),
    );

    expect(result).toEqual({ isDoubtful: false, reasons: [] });
  });

  it('is still doubtful on a real mismatch next to a withholding row, with the tax base only', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({
        header: { subtotal: 1000, totalTax: 60, total: 1100 },
        taxes: [
          { kind: 'TAX', taxableAmount: 1000 },
          { kind: 'WITHHOLDING', taxableAmount: 1000 },
        ],
      }),
    );

    expect(result.reasons).toEqual([
      { code: 'TOTALS_MISMATCH', taxBase: 1000, taxAmount: 60, total: 1100 },
    ]);
  });

  it('falls back to the read subtotal when only non-tax rows carry a base', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({
        header: { subtotal: 1000, totalTax: 60, total: 1060 },
        taxes: [
          { kind: 'TAX', taxableAmount: null },
          { kind: 'WITHHOLDING', taxableAmount: 1000 },
        ],
      }),
    );

    expect(result.isDoubtful).toBe(false);
  });

  it('is doubtful when the printed tax summary ignores a commission (Europcar)', () => {
    // The printed summary leaves the negative commission line out: base 221.21 (191.21 + 30.00)
    // and tax 40.15, against a printed total of 235.54 that already includes the commission.
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({
        header: { subtotal: 199.87, totalTax: 40.15, total: 235.54 },
        taxes: [
          { kind: 'TAX', taxableAmount: 191.21 },
          { kind: 'TAX', taxableAmount: 30 },
        ],
      }),
    );

    expect(result.isDoubtful).toBe(true);
    expect(result.reasons).toEqual([
      { code: 'TOTALS_MISMATCH', taxBase: 221.21, taxAmount: 40.15, total: 235.54 },
    ]);
  });

  it('keeps every reason when several apply', () => {
    const result = businessPartnerPortalAssessExtractionDoubt(
      reading({ needsReview: true, header: { invoiceDate: null, total: 500 } }),
    );

    expect(result.reasons.map((reason) => reason.code)).toEqual([
      'MODEL_NEEDS_REVIEW',
      'KEY_FIELD_MISSING',
      'TOTALS_MISMATCH',
    ]);
  });
});
