import {
  BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES,
  businessPartnerPortalReadPrintedInvoiceFigures,
} from './business-partner-portal-read-printed-invoice-figures.function.js';

const ocrData = {
  classification: { isInvoice: true, needsReview: true, reviewReason: 'x' },
  header: { subtotal: 427.09, totalTax: 7.91, total: 435 },
  lines: [
    { description: 'Cancellation Chg', quantity: 1, unitPrice: 87, amount: 87, taxRate: 10 },
    { description: 'Room', quantity: 2, unitPrice: 15, amount: 30, taxRate: null },
  ],
  taxes: [
    { kind: 'TAX', rate: 10, taxableAmount: 79.09, taxAmount: 7.91 },
    { kind: 'TAX', rate: null, taxableAmount: 348, taxAmount: 0 },
  ],
  extraFields: [],
};

describe('businessPartnerPortalReadPrintedInvoiceFigures', () => {
  it('narrows the raw step 1 answer to the printed lines, summary rows, subtotal and total', () => {
    expect(businessPartnerPortalReadPrintedInvoiceFigures(ocrData)).toEqual({
      lines: [
        {
          quantity: 1,
          unitPrice: 87,
          discountAmount: 0,
          discountPercent: 0,
          amount: 87,
          taxRate: 10,
        },
        {
          quantity: 2,
          unitPrice: 15,
          discountAmount: 0,
          discountPercent: 0,
          amount: 30,
          taxRate: null,
        },
      ],
      subtotal: 427.09,
      total: 435,
      taxes: ocrData.taxes,
    });
  });

  describe('the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)', () => {
    const withLines = (lines: unknown[]) => ({ ...ocrData, lines });

    it('carries discountAmount and discountPercent of each line', () => {
      const figures = businessPartnerPortalReadPrintedInvoiceFigures(
        withLines([
          {
            quantity: 1,
            unitPrice: 82.24,
            discountAmount: 15,
            discountPercent: 18.24,
            amount: 67.24,
            taxRate: 10,
          },
        ]),
      );

      expect(figures?.lines).toEqual([
        {
          quantity: 1,
          unitPrice: 82.24,
          discountAmount: 15,
          discountPercent: 18.24,
          amount: 67.24,
          taxRate: 10,
        },
      ]);
    });

    it('reads a stored step-one-v11 answer, which has no such fields, as a 0 discount and not as null', () => {
      const figures = businessPartnerPortalReadPrintedInvoiceFigures(
        withLines([{ quantity: 1, unitPrice: 87, amount: 87, taxRate: 10 }]),
      );

      expect(figures?.lines[0]).toMatchObject({ discountAmount: 0, discountPercent: 0 });
    });

    it('returns null when a discount is not a number', () => {
      expect(
        businessPartnerPortalReadPrintedInvoiceFigures(
          withLines([
            { quantity: 1, unitPrice: 87, discountAmount: '15', amount: 72, taxRate: 10 },
          ]),
        ),
      ).toBeNull();
    });
  });

  it('reads a missing subtotal or total as null', () => {
    const figures = businessPartnerPortalReadPrintedInvoiceFigures({
      ...ocrData,
      header: { subtotal: null },
    });

    expect(figures).toMatchObject({ subtotal: null, total: null });
  });

  it.each([
    ['null', null],
    ['text', 'x'],
    ['a list', []],
    ['no header', { ...ocrData, header: undefined }],
    ['lines that are not a list', { ...ocrData, lines: {} }],
    ['taxes that are not a list', { ...ocrData, taxes: 3 }],
    ['a line that is not an object', { ...ocrData, lines: [1] }],
    ['a line amount that is a text', { ...ocrData, lines: [{ amount: '87', taxRate: null }] }],
    ['a tax row with an unknown kind', { ...ocrData, taxes: [{ kind: 'X', rate: 1 }] }],
    ['a tax row rate that is a text', { ...ocrData, taxes: [{ kind: 'TAX', rate: '10' }] }],
  ])('returns null for %s: the invoice has no printed figures to rely on', (_label, value) => {
    expect(businessPartnerPortalReadPrintedInvoiceFigures(value)).toBeNull();
  });

  describe('expands a grouped step 1 answer into one printed line per printed line (BR-BPP-SUPPLIER-DOCUMENT-036)', () => {
    const city = { description: 'City Tax', quantity: 1, unitPrice: 2.5, amount: 2.5, taxRate: 10 };
    const zero = { discountAmount: 0, discountPercent: 0 };
    const printed = { quantity: 1, unitPrice: 2.5, ...zero, amount: 2.5, taxRate: 10 };
    const room = { quantity: 2, unitPrice: 15, ...zero, amount: 30, taxRate: null };
    const withLines = (lines: unknown[]) => ({ ...ocrData, lines });

    it('turns an entry with printedCount 3 into three equal printed lines, in order', () => {
      const figures = businessPartnerPortalReadPrintedInvoiceFigures(
        withLines([
          { ...city, printedCount: 3 },
          { ...ocrData.lines[1], printedCount: 1 },
        ]),
      );

      expect(figures?.lines).toEqual([printed, printed, printed, room]);
    });

    it.each([
      ['absent', undefined],
      ['null', null],
      ['0', 0],
      ['negative', -2],
    ])(
      'counts a printedCount that is %s as 1 (readings stored before v10)',
      (_label, printedCount) => {
        const figures = businessPartnerPortalReadPrintedInvoiceFigures(
          withLines([{ ...city, printedCount }]),
        );

        expect(figures?.lines).toEqual([printed]);
      },
    );

    it.each([
      ['a fraction', 2.5],
      ['a text', '3'],
    ])('returns null for a printedCount that is %s', (_label, printedCount) => {
      expect(
        businessPartnerPortalReadPrintedInvoiceFigures(withLines([{ ...city, printedCount }])),
      ).toBeNull();
    });

    it('expands up to the cap of the step 1 mapper', () => {
      const figures = businessPartnerPortalReadPrintedInvoiceFigures(
        withLines([{ ...city, printedCount: BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES }]),
      );

      expect(figures?.lines).toHaveLength(BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES);
    });

    it.each([
      ['one entry', [{ ...city, printedCount: BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES + 1 }]],
      [
        'the sum of several entries',
        [
          { ...city, printedCount: BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES },
          { ...ocrData.lines[1], printedCount: 1 },
        ],
      ],
      ['a huge printedCount', [{ ...city, printedCount: 1_000_000_000 }]],
    ])('returns null when %s expands over the cap, without expanding it', (_label, lines) => {
      expect(businessPartnerPortalReadPrintedInvoiceFigures(withLines(lines))).toBeNull();
    });
  });
});
