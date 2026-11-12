import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/index.js';
import { businessPartnerPortalCheckExtractionDoubt } from './business-partner-portal-check-extraction-doubt.function.js';

type Reading = Pick<BusinessPartnerPortalInvoiceOcrResult, 'classification' | 'header'>;

const reading = (
  header: Partial<Reading['header']> = {},
  classification: Partial<Reading['classification']> = {},
): Reading => ({
  classification: { isInvoice: true, needsReview: false, reviewReason: null, ...classification },
  header: {
    supplierTaxId: 'ESB12345678',
    supplierName: 'Supplier SL',
    supplierAddress: null,
    customerTaxId: null,
    invoiceNumber: 'F-1',
    invoiceDate: '2026-10-01',
    dueDate: null,
    paymentTerms: null,
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
    ...header,
  },
});

const codes = (result: Reading): string[] =>
  businessPartnerPortalCheckExtractionDoubt(result).map((reason) => reason.code);

describe('businessPartnerPortalCheckExtractionDoubt', () => {
  it('finds no reason in a clean invoice', () => {
    expect(businessPartnerPortalCheckExtractionDoubt(reading())).toEqual([]);
  });

  it('reports MODEL_REQUESTED_REVIEW with the reason the model gave', () => {
    const reasons = businessPartnerPortalCheckExtractionDoubt(
      reading({}, { needsReview: true, reviewReason: 'Advance deducted' }),
    );

    expect(reasons).toEqual([
      { code: 'MODEL_REQUESTED_REVIEW', detail: { reviewReason: 'Advance deducted' } },
    ]);
  });

  it('reports MODEL_REQUESTED_REVIEW without a reason when the model gave none', () => {
    const reasons = businessPartnerPortalCheckExtractionDoubt(reading({}, { needsReview: true }));

    expect(reasons).toEqual([
      { code: 'MODEL_REQUESTED_REVIEW', detail: { reviewReason: null } },
    ]);
  });

  it.each([null, '', '   '])('reports MISSING_INVOICE_NUMBER for %j', (invoiceNumber) => {
    expect(codes(reading({ invoiceNumber }))).toEqual(['MISSING_INVOICE_NUMBER']);
  });

  it.each([null, ''])('reports MISSING_INVOICE_DATE for %j', (invoiceDate) => {
    expect(codes(reading({ invoiceDate }))).toEqual(['MISSING_INVOICE_DATE']);
  });

  it('reports MISSING_TOTAL, and not a reconciliation failure, when there is no total', () => {
    expect(codes(reading({ total: null }))).toEqual(['MISSING_TOTAL']);
  });

  it('does not treat a total of zero as missing', () => {
    expect(codes(reading({ subtotal: 0, totalTax: 0, total: 0 }))).toEqual([]);
  });

  it('reports TOTALS_DO_NOT_RECONCILE with the amounts and the signed difference', () => {
    const reasons = businessPartnerPortalCheckExtractionDoubt(
      reading({ subtotal: 221.21, totalTax: 40.15, total: 235.54 }),
    );

    expect(reasons).toEqual([
      {
        code: 'TOTALS_DO_NOT_RECONCILE',
        detail: { subtotal: 221.21, taxAmount: 40.15, totalAmount: 235.54, difference: 25.82 },
      },
    ]);
  });

  it('accepts a difference of one cent', () => {
    expect(codes(reading({ subtotal: 100, totalTax: 21, total: 120.99 }))).toEqual([]);
    expect(codes(reading({ subtotal: 100, totalTax: 21, total: 121.01 }))).toEqual([]);
  });

  it('flags a difference of two cents', () => {
    expect(codes(reading({ subtotal: 100, totalTax: 21, total: 120.98 }))).toEqual([
      'TOTALS_DO_NOT_RECONCILE',
    ]);
    expect(codes(reading({ subtotal: 100, totalTax: 21, total: 121.02 }))).toEqual([
      'TOTALS_DO_NOT_RECONCILE',
    ]);
  });

  it('compares in integer cents, so floating point noise is not a difference', () => {
    // 0.1 + 0.2 is 0.30000000000000004 in floating point.
    expect(codes(reading({ subtotal: 0.1, totalTax: 0.2, total: 0.3 }))).toEqual([]);
  });

  it('counts a null subtotal as 0', () => {
    expect(codes(reading({ subtotal: null, totalTax: 21, total: 21 }))).toEqual([]);
    expect(codes(reading({ subtotal: null, totalTax: 21, total: 121 }))).toEqual([
      'TOTALS_DO_NOT_RECONCILE',
    ]);
  });

  it('counts a null tax as 0', () => {
    expect(codes(reading({ subtotal: 100, totalTax: null, total: 100 }))).toEqual([]);
    expect(codes(reading({ subtotal: 100, totalTax: null, total: 121 }))).toEqual([
      'TOTALS_DO_NOT_RECONCILE',
    ]);
  });

  it('lists every reason that applies, in a stable order', () => {
    expect(
      codes(
        reading(
          { invoiceNumber: null, invoiceDate: null, subtotal: 10, totalTax: 1, total: 50 },
          { needsReview: true, reviewReason: 'x' },
        ),
      ),
    ).toEqual([
      'MODEL_REQUESTED_REVIEW',
      'MISSING_INVOICE_NUMBER',
      'MISSING_INVOICE_DATE',
      'TOTALS_DO_NOT_RECONCILE',
    ]);
  });
});
