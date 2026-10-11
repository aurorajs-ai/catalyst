import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice } from './business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';

const ocrResult = (
  overrides: Partial<BusinessPartnerPortalInvoiceOcrResult> = {},
): BusinessPartnerPortalInvoiceOcrResult => ({
  classification: { isInvoice: true, confidence: 0.9 },
  header: {
    supplierTaxId: 'B12345678',
    supplierName: 'ACME SL',
    supplierAddress: null,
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
        supplierAddressLine1: null,
        supplierAddressLine2: null,
        supplierCity: null,
        supplierPostalCode: null,
        supplierProvince: null,
        supplierCountryCode: null,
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
        hasManualTaxAmounts: true,
        extractedData: expect.any(Object),
      });
    });

    it('keeps the missing read data as null and defaults the amounts to 0', () => {
      const { header } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: {
            supplierTaxId: null,
            supplierName: null,
            supplierAddress: null,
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
        supplierAddressLine1: null,
        supplierAddressLine2: null,
        supplierCity: null,
        supplierPostalCode: null,
        supplierProvince: null,
        supplierCountryCode: null,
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
        hasManualTaxAmounts: true,
        extractedData: expect.any(Object),
      });
    });

    describe('supplier address', () => {
      const withAddress = (country: string | null, overrides = {}) =>
        businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
          ocrResult({
            header: {
              ...ocrResult().header,
              supplierAddress: {
                addressLine1: '1 Fictitious Street',
                addressLine2: 'Floor 2',
                city: 'Madrid',
                postalCode: '28001',
                province: 'Madrid',
                country,
                ...overrides,
              },
            },
          }),
          { legalEntityId: null },
        ).header;

      it('writes the address fields and an alpha-2 country code', () => {
        expect(withAddress('ES')).toMatchObject({
          supplierAddressLine1: '1 Fictitious Street',
          supplierAddressLine2: 'Floor 2',
          supplierCity: 'Madrid',
          supplierPostalCode: '28001',
          supplierProvince: 'Madrid',
          supplierCountryCode: 'ES',
        });
      });

      it('upper-cases a lower-case alpha-2 country', () => {
        expect(withAddress('es').supplierCountryCode).toBe('ES');
      });

      it.each(['ESP', 'Spain', null])(
        'leaves the country code null for %j and stores the rest',
        (country) => {
          const header = withAddress(country);

          expect(header.supplierCountryCode).toBeNull();
          expect(header.supplierCity).toBe('Madrid');
          expect(header.supplierAddressLine1).toBe('1 Fictitious Street');
        },
      );

      it('cuts over-long values to the column length', () => {
        const header = withAddress('ES', {
          addressLine1: 'a'.repeat(300),
          addressLine2: 'b'.repeat(300),
          city: 'c'.repeat(200),
          postalCode: 'd'.repeat(100),
          province: 'e'.repeat(200),
        });

        expect(header.supplierAddressLine1).toHaveLength(255);
        expect(header.supplierAddressLine2).toHaveLength(255);
        expect(header.supplierCity).toHaveLength(128);
        expect(header.supplierPostalCode).toHaveLength(64);
        expect(header.supplierProvince).toHaveLength(128);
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

  describe('review flags and extraction snapshot', () => {
    const withLinesAndTaxes = () =>
      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            { description: 'Widget', quantity: 2, unitPrice: 10, amount: 20, taxRate: 21 },
            { description: 'Service', quantity: 1, unitPrice: 80, amount: 80, taxRate: null },
          ],
          taxes: [{ rate: 21, taxableAmount: 20, taxAmount: 4.2 }],
        }),
        { legalEntityId: 'le-1' },
      );

    it('marks the invoice with manual tax amounts: the breakdown stores the amounts read', () => {
      expect(withLinesAndTaxes().header.hasManualTaxAmounts).toBe(true);
    });

    it('stores the mapped header, positions with their taxes and tax breakdown as the snapshot', () => {
      const mapped = withLinesAndTaxes();

      expect(mapped.header.extractedData).toEqual({
        header: {
          supplierLegalName: 'ACME SL',
          supplierTin: 'B12345678',
          supplierAddressLine1: null,
          supplierAddressLine2: null,
          supplierCity: null,
          supplierPostalCode: null,
          supplierProvince: null,
          supplierCountryCode: null,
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
        },
        positions: mapped.positions,
        taxBreakdowns: mapped.taxBreakdowns,
      });
      expect(mapped.header.extractedData.positions).toHaveLength(2);
      expect(mapped.header.extractedData.positions[0].taxes).toEqual([{ percentage: 21 }]);
      expect(mapped.header.extractedData.taxBreakdowns).toEqual([
        { percentage: 21, base: 20, amount: 4.2 },
      ]);
    });

    it('does not nest the snapshot or the flag inside the snapshot header', () => {
      const { extractedData } = withLinesAndTaxes().header;

      expect(extractedData.header).not.toHaveProperty('extractedData');
      expect(extractedData.header).not.toHaveProperty('hasManualTaxAmounts');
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
