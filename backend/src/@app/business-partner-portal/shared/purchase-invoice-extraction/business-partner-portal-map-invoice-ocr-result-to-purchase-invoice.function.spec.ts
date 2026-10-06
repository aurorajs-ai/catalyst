import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice } from './business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';

const ocrResult = (
  overrides: Partial<BusinessPartnerPortalInvoiceOcrResult> = {},
): BusinessPartnerPortalInvoiceOcrResult => ({
  classification: { isInvoice: true, confidence: 0.9 },
  header: {
    supplierTaxId: 'B12345678',
    supplierName: 'ACME SL',
    customerTaxId: 'A87654321',
    invoiceNumber: 'F-2026-77',
    invoiceDate: '2026-09-01',
    dueDate: '2026-10-01',
    paymentTerms: 'Net 30',
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
  },
  lines: [],
  taxes: [],
  extraFields: [],
  tables: [],
  rawResponse: {},
  ...overrides,
});

describe('businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice', () => {
  describe('header', () => {
    it('maps every header field the OCR returns', () => {
      const { header } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(ocrResult(), {
        legalEntityId: 'le-1',
      });

      expect(header).toEqual({
        supplierLegalName: 'ACME SL',
        supplierTin: 'B12345678',
        legalEntityTin: 'A87654321',
        supplierInvoiceNumber: 'F-2026-77',
        invoiceDate: '2026-09-01',
        dueDate: '2026-10-01',
        currencyCode: 'EUR',
        subtotal: 100,
        taxAmount: 21,
        totalAmount: 121,
        discountAmount: 0,
        paidAmount: 0,
        legalEntityId: 'le-1',
      });
    });

    it('keeps the missing read data as null and defaults the amounts to 0', () => {
      const { header } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: {
            supplierTaxId: null,
            supplierName: null,
            customerTaxId: null,
            invoiceNumber: null,
            invoiceDate: null,
            dueDate: null,
            paymentTerms: null,
            currencyCode: null,
            subtotal: null,
            totalTax: null,
            total: null,
          },
        }),
        { legalEntityId: null },
      );

      expect(header).toEqual({
        supplierLegalName: null,
        supplierTin: null,
        legalEntityTin: null,
        supplierInvoiceNumber: null,
        invoiceDate: null,
        dueDate: null,
        currencyCode: null,
        subtotal: 0,
        taxAmount: 0,
        totalAmount: 0,
        discountAmount: 0,
        paidAmount: 0,
        legalEntityId: null,
      });
    });

    it('never fills the relations the identification step resolves later', () => {
      const { header } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(ocrResult(), {
        legalEntityId: null,
      });

      expect(header).not.toHaveProperty('businessPartnerId');
      expect(header).not.toHaveProperty('fiscalPositionId');
      expect(header).not.toHaveProperty('paymentMethodId');
    });
  });

  describe('positions', () => {
    it('numbers the lines from 1 and maps what the OCR returns', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            { description: 'Widget', quantity: 2, unitPrice: 10, amount: 20, taxRate: 21 },
            { description: 'Service', quantity: 1, unitPrice: 80, amount: 80, taxRate: null },
          ],
        }),
        { legalEntityId: null },
      );

      expect(positions).toEqual([
        {
          position: {
            positionNumber: 1,
            description: 'Widget',
            quantity: 2,
            unitPrice: 10,
            discountPercent: 0,
            discountAmount: 0,
            subtotal: 20,
            positionTotal: 20,
          },
          taxes: [{ percentage: 21 }],
        },
        {
          position: {
            positionNumber: 2,
            description: 'Service',
            quantity: 1,
            unitPrice: 80,
            discountPercent: 0,
            discountAmount: 0,
            subtotal: 80,
            positionTotal: 80,
          },
          taxes: [],
        },
      ]);
    });

    it('applies the column defaults when the OCR returns nulls', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            { description: null, quantity: null, unitPrice: null, amount: null, taxRate: null },
          ],
        }),
        { legalEntityId: null },
      );

      expect(positions[0].position).toMatchObject({
        description: '',
        quantity: 1,
        unitPrice: 0,
        subtotal: 0,
        positionTotal: 0,
      });
      expect(positions[0].taxes).toEqual([]);
    });

    it('computes the subtotal as quantity x unit price and keeps the printed amount as the position total', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            { description: 'Bulk', quantity: 3, unitPrice: 3.333, amount: 10.5, taxRate: null },
          ],
        }),
        { legalEntityId: null },
      );

      expect(positions[0].position).toMatchObject({ subtotal: 10, positionTotal: 10.5 });
    });

    it('takes the subtotal from the printed amount when quantity or unit price is missing', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            { description: 'Lump sum', quantity: null, unitPrice: null, amount: 55, taxRate: null },
          ],
        }),
        { legalEntityId: null },
      );

      expect(positions[0].position).toMatchObject({ subtotal: 55, positionTotal: 55 });
    });

    it('truncates a description longer than the column to its 510 characters', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            { description: 'x'.repeat(600), quantity: 1, unitPrice: 1, amount: 1, taxRate: null },
          ],
        }),
        { legalEntityId: null },
      );

      expect(positions[0].position.description).toHaveLength(510);
    });

    it('keeps a 0% rate as a tax row: the invoice printed it', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [{ description: 'Exempt', quantity: 1, unitPrice: 5, amount: 5, taxRate: 0 }],
        }),
        { legalEntityId: null },
      );

      expect(positions[0].taxes).toEqual([{ percentage: 0 }]);
    });
  });

  describe('tax breakdown', () => {
    it('maps rate, taxable base and tax amount as printed, with no catalogue match', () => {
      const { taxBreakdowns } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          taxes: [
            { rate: 21, taxableAmount: 100, taxAmount: 21 },
            { rate: null, taxableAmount: null, taxAmount: null },
          ],
        }),
        { legalEntityId: null },
      );

      expect(taxBreakdowns).toEqual([
        { percentage: 21, base: 100, amount: 21 },
        { percentage: null, base: null, amount: null },
      ]);
    });
  });
});
