import {
  businessPartnerPortalToStepOneFinalValues,
  type BusinessPartnerPortalStepOneFinalValuesInput,
} from './business-partner-portal-to-step-one-final-values.function.js';

const answerLine = {
  description: 'Widget',
  quantity: 2,
  unitPrice: 50,
  discountAmount: 0,
  discountPercent: 0,
  amount: 100,
  taxRate: 21,
  printedCount: 1,
};

const answerHeader = {
  supplierTaxId: 'B00000000',
  supplierName: 'Supplier SL',
  supplierAddress: null,
  customerTaxId: 'B11111111',
  invoiceNumber: 'F-1',
  invoiceDate: '2026-05-03',
  dueDate: '',
  paymentTerms: '30 days',
  currencyCode: 'EUR',
  subtotal: 100,
  totalTax: 21,
  total: 121,
};

const position = {
  positionNumber: 1,
  description: 'Widget',
  quantity: 2,
  unitPrice: 50,
  discountAmount: 0,
  discountPercent: 0,
  positionTotal: 100,
};

const header = {
  supplierInvoiceNumber: 'F-1',
  invoiceDate: '2026-05-03',
  dueDate: null,
  currencyCode: 'EUR',
  subtotal: 100,
  taxAmount: 21,
  totalAmount: 121,
};

interface Scenario {
  answer?: {
    header?: Record<string, unknown>;
    lines?: Record<string, unknown>[];
    taxes?: Record<string, unknown>[];
  };
  snapshot?: {
    header?: Record<string, unknown>;
    positions?: Record<string, unknown>[];
    replacedFields?: string[];
    taxBreakdowns?: Record<string, unknown>[];
    taxRates?: (number | null)[];
  };
  invoice?: {
    header?: Record<string, unknown>;
    positions?: Record<string, unknown>[];
    taxBreakdowns?: Record<string, unknown>[];
  };
}

/** An invoice read from one line and approved untouched, with the given parts replaced. */
function input({ answer = {}, snapshot = {}, invoice = {} }: Scenario = {}) {
  const snapshotPositions = snapshot.positions ?? [position];

  return {
    answer: {
      classification: { isInvoice: true, needsReview: false, reviewReason: '' },
      header: { ...answerHeader, ...answer.header },
      lines: answer.lines ?? [answerLine],
      taxes: answer.taxes ?? [{ kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 }],
      extraFields: [{ name: 'costCenter', value: 'A1' }],
    },
    snapshot: {
      header: { ...header, ...snapshot.header },
      positions: snapshotPositions.map((row, index) => {
        const rate = snapshot.taxRates ? snapshot.taxRates[index] : 21;

        return { position: row, taxes: rate == null ? [] : [{ percentage: rate }] };
      }),
      taxBreakdowns: snapshot.taxBreakdowns ?? [{ percentage: 21, base: 100, amount: 21 }],
      readings: [{ step: 'STEP_TWO', model: 'm', replacedFields: snapshot.replacedFields ?? [] }],
    },
    invoice: {
      // The database answers a numeric column as text.
      header: {
        ...header,
        subtotal: '100.00',
        taxAmount: '21.00',
        totalAmount: '121.00',
        ...invoice.header,
      },
      positions: (invoice.positions ?? [position]).map((row, index) => ({
        positionNumber: index + 1,
        taxes: [{ percentage: '21.00' }],
        ...row,
      })),
      taxBreakdowns: invoice.taxBreakdowns ?? [
        { percentage: '21.00', base: '100.00', amount: '21.00' },
      ],
    },
  } as unknown as BusinessPartnerPortalStepOneFinalValuesInput;
}

const map = (scenario?: Scenario) => businessPartnerPortalToStepOneFinalValues(input(scenario));

describe('businessPartnerPortalToStepOneFinalValues', () => {
  it('sends an untouched invoice as the answer gave it, without supplier, customer or extra fields', () => {
    expect(map()).toEqual({
      classification: { isInvoice: true },
      header: {
        invoiceNumber: 'F-1',
        invoiceDate: '2026-05-03',
        dueDate: '',
        currencyCode: 'EUR',
        subtotal: 100,
        totalTax: 21,
        total: 121,
      },
      lines: [answerLine],
      taxes: [{ kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 }],
    });
  });

  it('sends the value a person corrected', () => {
    const values = map({
      invoice: { header: { invoiceDate: '2026-03-05', dueDate: '2026-06-01' } },
    });

    expect(values.header).toMatchObject({ invoiceDate: '2026-03-05', dueDate: '2026-06-01' });
  });

  it('sends a text a person removed as the empty text the model uses for "not found"', () => {
    const values = map({ invoice: { header: { supplierInvoiceNumber: null } } });

    expect(values.header).toMatchObject({ invoiceNumber: '' });
  });

  it('does not send a text the column cut', () => {
    const long = 'N'.repeat(70);
    const values = map({
      answer: { header: { invoiceNumber: long } },
      snapshot: { header: { supplierInvoiceNumber: long.slice(0, 64) } },
      invoice: { header: { supplierInvoiceNumber: long.slice(0, 64) } },
    });

    expect(values.header).not.toHaveProperty('invoiceNumber');
  });

  it('keeps a currency the code only wrote in capitals and leaves out one it could not read', () => {
    expect(map({ answer: { header: { currencyCode: 'eur' } } }).header).toMatchObject({
      currencyCode: 'eur',
    });

    const unreadable = map({
      answer: { header: { currencyCode: 'euros' } },
      snapshot: { header: { currencyCode: null } },
      invoice: { header: { currencyCode: 'EUR' } },
    });

    expect(unreadable.header).not.toHaveProperty('currencyCode');
  });

  it('does not send a header value step 2 replaced', () => {
    const values = map({
      snapshot: { header: { invoiceDate: '2026-03-05' }, replacedFields: ['invoiceDate'] },
      invoice: { header: { invoiceDate: '2026-03-05' } },
    });

    expect(values.header).not.toHaveProperty('invoiceDate');
  });

  it('does not send a total that no longer is the read one, because a save derives it', () => {
    const values = map({ invoice: { header: { totalAmount: '121.02' } } });

    expect(values.header).not.toHaveProperty('total');
    expect(values.header).toHaveProperty('subtotal', 100);
  });

  it('sends one line for identical positions and leaves out the field one of them changed', () => {
    const values = map({
      answer: { lines: [{ ...answerLine, printedCount: 2 }] },
      snapshot: { positions: [position, { ...position, positionNumber: 2 }] },
      invoice: { positions: [position, { ...position, positionNumber: 2, description: 'Other' }] },
    });
    const { description, ...expected } = { ...answerLine, printedCount: 2 };

    expect(values.lines).toEqual([expected]);
  });

  it('sends the field every identical position was corrected to', () => {
    const corrected = { ...position, description: 'Gadget' };
    const values = map({
      answer: { lines: [{ ...answerLine, printedCount: 2 }] },
      snapshot: { positions: [position, { ...position, positionNumber: 2 }] },
      invoice: { positions: [corrected, { ...corrected, positionNumber: 2 }] },
    });

    expect(values.lines).toMatchObject([{ description: 'Gadget' }]);
  });

  it('sends no line when a person split one', () => {
    const values = map({ invoice: { positions: [position, { ...position, positionNumber: 2 }] } });

    expect(values).not.toHaveProperty('lines');
  });

  it('sends no line when a person deleted one and added another', () => {
    const second = { ...position, positionNumber: 2, description: 'Bolt', positionTotal: 7 };
    const added = { ...position, positionNumber: 2, description: 'Freight', positionTotal: 12 };
    const values = map({
      answer: { lines: [answerLine, { ...answerLine, description: 'Bolt', amount: 7 }] },
      snapshot: { positions: [position, second] },
      invoice: { positions: [second, added] },
    });

    expect(values).not.toHaveProperty('lines');
  });

  it('leaves out the amounts the code converted from tax included', () => {
    const converted = { ...position, unitPrice: 41.3223, positionTotal: 82.6446 };
    const values = map({
      answer: { lines: [{ ...answerLine, unitPrice: 50, amount: 100 }] },
      snapshot: { positions: [converted] },
      invoice: { positions: [converted] },
    });

    expect(values.lines![0]).not.toHaveProperty('unitPrice');
    expect(values.lines![0]).not.toHaveProperty('amount');
    expect(values.lines![0]).toHaveProperty('quantity', 2);
  });

  it('leaves out a tax rate the code deduced and sends the one a person changed', () => {
    const deduced = map({ answer: { lines: [{ ...answerLine, taxRate: null }] } });

    expect(deduced.lines![0]).not.toHaveProperty('taxRate');

    const changed = map({ invoice: { positions: [{ ...position, taxes: [{ percentage: 10 }] }] } });

    expect(changed.lines![0]).toHaveProperty('taxRate', 10);
  });

  it('does not send the discount or amount a save derived from a corrected quantity', () => {
    const values = map({
      invoice: {
        positions: [{ ...position, quantity: 3, positionTotal: 150, discountPercent: 10 }],
      },
    });

    expect(values.lines![0]).toMatchObject({ quantity: 3, discountAmount: 0 });
    expect(values.lines![0]).not.toHaveProperty('discountPercent');
    expect(values.lines![0]).not.toHaveProperty('amount');
  });

  it('does not send a line value step 2 replaced', () => {
    const replaced = { ...position, quantity: 5 };
    const values = map({
      snapshot: { positions: [replaced], replacedFields: ['positions[1].quantity'] },
      invoice: { positions: [replaced] },
    });

    expect(values.lines![0]).not.toHaveProperty('quantity');
    expect(values.lines![0]).toHaveProperty('unitPrice', 50);
  });

  it('sends the tax summary only while its rows are the read ones', () => {
    const values = map({
      invoice: { taxBreakdowns: [{ percentage: 21, base: 90, amount: 18.9 }] },
    });

    expect(values).not.toHaveProperty('taxes');
  });
});
