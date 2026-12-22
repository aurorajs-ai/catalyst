import { businessPartnerPortalAnthropicMapStepOneAnswer } from './business-partner-portal-anthropic-map-step-one-answer.function.js';

const answer = (overrides: Record<string, unknown> = {}) => ({
  classification: { isInvoice: true, needsReview: false, reviewReason: null },
  header: {
    supplierTaxId: 'B12345678',
    supplierName: 'Acme SL',
    supplierAddress: {
      addressLine1: 'Calle Mayor 1',
      addressLine2: null,
      city: 'Madrid',
      postalCode: '28001',
      province: 'Madrid',
      country: 'ES',
    },
    customerTaxId: 'A87654321',
    invoiceNumber: 'F-2026-001',
    invoiceDate: '2026-01-31',
    dueDate: null,
    paymentTerms: null,
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
  },
  lines: [{ description: 'Room', quantity: 1, unitPrice: 100, amount: 100, taxRate: 21 }],
  taxes: [{ kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 }],
  extraFields: [{ name: 'agencyCode', value: 'MAD01' }],
  ...overrides,
});

const map = (value: unknown) =>
  businessPartnerPortalAnthropicMapStepOneAnswer(JSON.stringify(value));

describe('businessPartnerPortalAnthropicMapStepOneAnswer', () => {
  it('maps a valid answer to the port result and keeps the parsed answer as the raw response', () => {
    const result = map(answer());

    expect(result.classification).toEqual({
      isInvoice: true,
      needsReview: false,
      reviewReason: null,
    });
    expect(result.header).toMatchObject({
      supplierTaxId: 'B12345678',
      invoiceNumber: 'F-2026-001',
      total: 121,
      supplierAddress: { city: 'Madrid', country: 'ES' },
    });
    expect(result.lines).toEqual([
      {
        description: 'Room',
        quantity: 1,
        unitPrice: 100,
        discountAmount: 0,
        discountPercent: 0,
        amount: 100,
        taxRate: 21,
      },
    ]);
    expect(result.taxes).toEqual([{ kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 }]);
    expect(result.extraFields).toEqual([{ name: 'agencyCode', value: 'MAD01' }]);
    expect(result.rawResponse).toEqual(answer());
  });

  it('keeps nulls as nulls', () => {
    const result = map(
      answer({
        header: { ...answer().header, invoiceNumber: null, total: null, supplierAddress: null },
      }),
    );

    expect(result.header.invoiceNumber).toBeNull();
    expect(result.header.total).toBeNull();
    expect(result.header.supplierAddress).toBeNull();
  });

  it('reads an empty text as null, the way the schema asks the model to say "not shown"', () => {
    const result = map(
      answer({
        classification: { isInvoice: true, needsReview: false, reviewReason: '' },
        header: {
          ...answer().header,
          invoiceNumber: '',
          invoiceDate: '',
          currencyCode: '',
          supplierAddress: { ...answer().header.supplierAddress, addressLine2: '' },
        },
        extraFields: [{ name: 'agencyCode', value: '' }],
      }),
    );

    expect(result.classification.reviewReason).toBeNull();
    expect(result.header.invoiceNumber).toBeNull();
    expect(result.header.invoiceDate).toBeNull();
    expect(result.header.currencyCode).toBeNull();
    expect(result.header.supplierAddress?.addressLine2).toBeNull();
    expect(result.extraFields).toEqual([]);
  });

  it('reads an address whose parts are all null as no address', () => {
    const empty = {
      addressLine1: null,
      addressLine2: null,
      city: null,
      postalCode: null,
      province: null,
      country: null,
    };

    expect(
      map(answer({ header: { ...answer().header, supplierAddress: empty } })).header
        .supplierAddress,
    ).toBeNull();
  });

  it('keeps a negative line (a global commission or discount) as a line, untouched', () => {
    const result = map(
      answer({
        lines: [
          { description: 'Rental', quantity: 1, unitPrice: 100, amount: 100, taxRate: 21 },
          {
            description: 'Agency commission',
            quantity: 1,
            unitPrice: -10,
            amount: -10,
            taxRate: 21,
          },
        ],
      }),
    );

    expect(result.lines).toHaveLength(2);
    expect(result.lines[1]).toEqual({
      description: 'Agency commission',
      quantity: 1,
      unitPrice: -10,
      discountAmount: 0,
      discountPercent: 0,
      amount: -10,
      taxRate: 21,
    });
  });

  describe('carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)', () => {
    const commissioned = {
      description: 'Booking',
      quantity: 1,
      unitPrice: 82.24,
      discountAmount: 15,
      discountPercent: 0,
      amount: 67.24,
      taxRate: 10,
    };

    it('passes discountAmount and discountPercent to the OCR line', () => {
      const result = map(
        answer({ lines: [{ ...commissioned, discountPercent: 18.24, printedCount: 1 }] }),
      );

      expect(result.lines[0]).toMatchObject({ discountAmount: 15, discountPercent: 18.24 });
    });

    it('reads an absent or null discount as 0', () => {
      const { discountAmount: _a, discountPercent: _p, ...bare } = commissioned;
      const lines = map(
        answer({
          lines: [
            { ...bare, printedCount: 1 },
            { ...bare, discountAmount: null, discountPercent: null, printedCount: 1 },
          ],
        }),
      ).lines;

      expect(
        lines.map(({ discountAmount, discountPercent }) => [discountAmount, discountPercent]),
      ).toEqual([
        [0, 0],
        [0, 0],
      ]);
    });

    it('expands a printed line with its discount into equal lines that all keep it', () => {
      const lines = map(answer({ lines: [{ ...commissioned, printedCount: 3 }] })).lines;

      expect(lines).toHaveLength(3);
      expect(lines.every((line) => line.discountAmount === 15 && line.amount === 67.24)).toBe(true);
    });

    it('rejects a discount that is not a number', () => {
      expect(() =>
        map(answer({ lines: [{ ...commissioned, discountAmount: '15', printedCount: 1 }] })),
      ).toThrow();
    });
  });

  describe('expands each distinct line into printedCount equal lines (BR-BPP-SUPPLIER-DOCUMENT-036)', () => {
    const city = {
      description: 'City Tax',
      quantity: 1,
      unitPrice: 2.5,
      discountAmount: 0,
      discountPercent: 0,
      amount: 2.5,
      taxRate: 10,
    };
    const breakfast = {
      description: 'Standard Desayuno Grupo',
      quantity: 1,
      unitPrice: 12,
      discountAmount: 0,
      discountPercent: 0,
      amount: 12,
      taxRate: 10,
    };

    it('turns one entry with printedCount 3 into three equal lines, in order, without a printedCount field', () => {
      const result = map(
        answer({
          lines: [
            { ...city, printedCount: 3 },
            { ...breakfast, printedCount: 1 },
          ],
        }),
      );

      expect(result.lines).toEqual([city, city, city, breakfast]);
    });

    it('keeps a line printed once as one line', () => {
      expect(map(answer({ lines: [{ ...city, printedCount: 1 }] })).lines).toEqual([city]);
    });

    it('keeps a negative entry (discount, advance or deposit) with printedCount 1 as one line', () => {
      const advance = { ...city, description: 'Advance', amount: -50, unitPrice: -50 };

      expect(map(answer({ lines: [{ ...advance, printedCount: 1 }] })).lines).toEqual([advance]);
    });

    it.each([
      ['absent', undefined],
      ['null', null],
      ['0', 0],
      ['negative', -2],
    ])('counts a printedCount that is %s as 1', (_label, printedCount) => {
      expect(map(answer({ lines: [{ ...city, printedCount }] })).lines).toEqual([city]);
    });

    it('rejects one entry whose printedCount alone passes 2000 lines (a crafted document)', () => {
      expect(() => map(answer({ lines: [{ ...city, printedCount: 2001 }] }))).toThrow(
        'The Anthropic answer does not match the expected shape',
      );
    });

    it('rejects entries that together expand to 2001 lines', () => {
      expect(() =>
        map(
          answer({
            lines: [
              { ...city, printedCount: 1000 },
              { ...breakfast, printedCount: 1000 },
              { ...city, printedCount: 1 },
            ],
          }),
        ),
      ).toThrow('The Anthropic answer does not match the expected shape');
    });

    it('accepts exactly 2000 expanded lines', () => {
      const result = map(
        answer({
          lines: [
            { ...city, printedCount: 1000 },
            { ...breakfast, printedCount: 1000 },
          ],
        }),
      );

      expect(result.lines).toHaveLength(2000);
    });

    it('keeps the grouped answer as the raw response', () => {
      const grouped = answer({ lines: [{ ...city, printedCount: 3 }] });

      expect(map(grouped).rawResponse).toEqual(grouped);
    });

    it.each([
      ['a fraction', 2.5],
      ['a text', '3'],
    ])('rejects a printedCount that is %s', (_label, printedCount) => {
      expect(() => map(answer({ lines: [{ ...city, printedCount }] }))).toThrow(
        'The Anthropic answer does not match the expected shape',
      );
    });
  });

  it('drops an extra field the model did not find', () => {
    const result = map(
      answer({
        extraFields: [
          { name: 'agencyCode', value: null },
          { name: 'locator', value: 'XK29QZ' },
        ],
      }),
    );

    expect(result.extraFields).toEqual([{ name: 'locator', value: 'XK29QZ' }]);
  });

  it('keeps the reviewReason the model gave', () => {
    const result = map(
      answer({
        classification: { isInvoice: true, needsReview: true, reviewReason: 'Totals differ' },
      }),
    );

    expect(result.classification).toEqual({
      isInvoice: true,
      needsReview: true,
      reviewReason: 'Totals differ',
    });
  });

  it.each(['TAX', 'WITHHOLDING', 'EQUIVALENCE_SURCHARGE'])('keeps the tax row kind %s', (kind) => {
    const result = map(answer({ taxes: [{ kind, rate: 15, taxableAmount: 100, taxAmount: 15 }] }));

    expect(result.taxes[0]!.kind).toBe(kind);
  });

  describe('values that would fail the header insert (HR-ACL-002: narrowed at the boundary)', () => {
    const header = (overrides: Record<string, unknown>) =>
      map(answer({ header: { ...answer().header, ...overrides } })).header;

    it.each(['N/A', '2024-02-30', '31/01/2026', '2026-1-5', '2026-13-01', ''])(
      'turns the date %j into null',
      (date) => {
        const mapped = header({ invoiceDate: date, dueDate: date });

        expect(mapped.invoiceDate).toBeNull();
        expect(mapped.dueDate).toBeNull();
      },
    );

    it('keeps a real calendar date, leap days included', () => {
      expect(header({ invoiceDate: '2024-02-29', dueDate: '2026-12-31' })).toMatchObject({
        invoiceDate: '2024-02-29',
        dueDate: '2026-12-31',
      });
    });

    it.each(['EURO', 'E', '€', '', 'E1R'])('turns the currency %j into null', (code) => {
      expect(header({ currencyCode: code }).currencyCode).toBeNull();
    });

    it('keeps a three-letter currency, upper-cased', () => {
      expect(header({ currencyCode: 'usd' }).currencyCode).toBe('USD');
    });

    it('cuts the texts to the length of their columns', () => {
      const mapped = header({
        supplierName: 'n'.repeat(300),
        supplierTaxId: 't'.repeat(100),
        customerTaxId: 'c'.repeat(100),
        invoiceNumber: 'i'.repeat(100),
      });

      expect(mapped.supplierName).toHaveLength(255);
      expect(mapped.supplierTaxId).toHaveLength(64);
      expect(mapped.customerTaxId).toHaveLength(64);
      expect(mapped.invoiceNumber).toHaveLength(64);
    });
  });

  it('rejects text that is not JSON', () => {
    expect(() => businessPartnerPortalAnthropicMapStepOneAnswer('not json')).toThrow(
      'The Anthropic answer is not valid JSON.',
    );
  });

  it.each([
    ['a non-object answer', []],
    ['a missing classification', { ...answer(), classification: undefined }],
    [
      'a non-boolean isInvoice',
      answer({ classification: { isInvoice: 'yes', needsReview: false, reviewReason: null } }),
    ],
    ['a missing header', { ...answer(), header: undefined }],
    ['lines that are not a list', answer({ lines: {} })],
    ['taxes that are not a list', answer({ taxes: null })],
    [
      'a tax row of an unknown kind',
      answer({ taxes: [{ kind: 'SURTAX', rate: 1, taxableAmount: 1, taxAmount: 1 }] }),
    ],
    ['a tax row without a kind', answer({ taxes: [{ rate: 1, taxableAmount: 1, taxAmount: 1 }] })],
    ['an amount that is a text', answer({ header: { ...answer().header, total: '121' } })],
    ['a line without an object shape', answer({ lines: ['Room'] })],
    ['an extra field without a name', answer({ extraFields: [{ value: 'x' }] })],
  ])('rejects %s', (_label, value) => {
    expect(() => map(value)).toThrow('The Anthropic answer does not match the expected shape');
  });
});
