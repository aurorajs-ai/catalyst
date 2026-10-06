import type {
  BusinessPartnerPortalAzureAnalyzeResult,
  BusinessPartnerPortalAzureField,
} from '../types/index.js';
import { businessPartnerPortalAzureMapInvoiceResult } from './business-partner-portal-azure-map-invoice-result.function.js';

// Reduced Azure `analyzeResult` objects: the value kinds measured in the spike (rates are
// always text, amounts are `currency`, dates are `valueDate`), with fictitious values.
const text = (value: string, confidence = 0.9): BusinessPartnerPortalAzureField => ({
  content: value,
  valueString: value,
  confidence,
});
const money = (amount: number, currencyCode = 'EUR'): BusinessPartnerPortalAzureField => ({
  content: String(amount),
  valueCurrency: { amount, currencyCode },
  confidence: 0.9,
});
const date = (value: string): BusinessPartnerPortalAzureField => ({
  content: value,
  valueDate: value,
  confidence: 0.9,
});
const item = (
  valueObject: Record<string, BusinessPartnerPortalAzureField>,
): BusinessPartnerPortalAzureField => ({ valueObject, confidence: 0.9 });

const fullInvoice = (): BusinessPartnerPortalAzureAnalyzeResult => ({
  documents: [
    {
      fields: {
        VendorTaxId: text('XX00000001'),
        VendorName: text('Fictitious Supplies Ltd'),
        CustomerTaxId: text('XX00000002'),
        InvoiceId: text('FCT-0001'),
        InvoiceDate: date('2026-02-01'),
        DueDate: date('2026-03-03'),
        PaymentTerm: text('Net 30'),
        CurrencyCode: text('EUR'),
        SubTotal: money(100.455),
        TotalTax: money(21.0956),
        InvoiceTotal: money(121.5506),
        Items: {
          valueArray: [
            item({
              Description: text('Fictitious service A'),
              Quantity: { content: '2', valueNumber: 2, confidence: 0.9 },
              UnitPrice: money(30.125),
              Amount: money(60.25),
              TaxRate: text('0%[1]'),
            }),
            item({
              Description: text('Fictitious service B'),
              Quantity: { content: '1', valueNumber: 1, confidence: 0.9 },
              UnitPrice: money(40.205),
              Amount: money(40.205),
            }),
          ],
        },
        TaxDetails: {
          valueArray: [
            item({ Rate: text('21%'), Amount: money(16.125) }),
            item({ Rate: text('10%:'), Amount: money(5.0125) }),
          ],
        },
      },
    },
  ],
});

describe('businessPartnerPortalAzureMapInvoiceResult', () => {
  describe('header', () => {
    it('maps every header field', () => {
      const { header } = businessPartnerPortalAzureMapInvoiceResult(fullInvoice(), []);

      expect(header).toEqual({
        supplierTaxId: 'XX00000001',
        supplierName: 'Fictitious Supplies Ltd',
        supplierAddress: null,
        customerTaxId: 'XX00000002',
        invoiceNumber: 'FCT-0001',
        invoiceDate: '2026-02-01',
        dueDate: '2026-03-03',
        paymentTerms: 'Net 30',
        currencyCode: 'EUR',
        subtotal: 100.455,
        totalTax: 21.0956,
        total: 121.5506,
      });
    });

    it('falls back to the InvoiceTotal currency code when CurrencyCode is absent', () => {
      const result = fullInvoice();
      delete result.documents![0]!.fields!.CurrencyCode;
      result.documents![0]!.fields!.InvoiceTotal = money(121, 'USD');

      expect(businessPartnerPortalAzureMapInvoiceResult(result, []).header.currencyCode).toBe(
        'USD',
      );
    });

    describe('supplier address', () => {
      const address = (
        valueAddress: NonNullable<BusinessPartnerPortalAzureField['valueAddress']>,
      ): BusinessPartnerPortalAzureField => ({ valueAddress, confidence: 0.9 });

      it('maps VendorAddress field by field', () => {
        const result = fullInvoice();
        result.documents![0]!.fields!.VendorAddress = address({
          streetAddress: '1 Fictitious Street',
          unit: 'Floor 2',
          postalCode: '28001',
          city: 'Madrid',
          state: 'Madrid',
          countryRegion: 'ES',
        });

        expect(
          businessPartnerPortalAzureMapInvoiceResult(result, []).header.supplierAddress,
        ).toEqual({
          addressLine1: '1 Fictitious Street',
          addressLine2: 'Floor 2',
          city: 'Madrid',
          postalCode: '28001',
          province: 'Madrid',
          country: 'ES',
        });
      });

      it('builds the first line from house number and road when streetAddress is absent', () => {
        const result = fullInvoice();
        result.documents![0]!.fields!.VendorAddress = address({
          houseNumber: '12',
          road: 'Calle Ficticia',
          city: 'Madrid',
        });

        expect(
          businessPartnerPortalAzureMapInvoiceResult(result, []).header.supplierAddress,
        ).toEqual({
          addressLine1: '12 Calle Ficticia',
          addressLine2: null,
          city: 'Madrid',
          postalCode: null,
          province: null,
          country: null,
        });
      });

      it('is null as a whole when the provider read no VendorAddress', () => {
        const { header } = businessPartnerPortalAzureMapInvoiceResult(fullInvoice(), []);

        expect(header.supplierAddress).toBeNull();
        expect(header.invoiceNumber).toBe('FCT-0001');
      });
    });

    it('keeps a field the provider did not read as null and the rest intact', () => {
      const result = fullInvoice();
      delete result.documents![0]!.fields!.VendorTaxId;

      const { header } = businessPartnerPortalAzureMapInvoiceResult(result, []);

      expect(header.supplierTaxId).toBeNull();
      expect(header.invoiceNumber).toBe('FCT-0001');
      expect(header.total).toBe(121.5506);
    });

    it('returns null everywhere, and empty collections, for an empty analysis', () => {
      const mapped = businessPartnerPortalAzureMapInvoiceResult({}, ['Anything']);

      expect(Object.values(mapped.header).every((value) => value === null)).toBe(true);
      expect(mapped.lines).toEqual([]);
      expect(mapped.taxes).toEqual([]);
      expect(mapped.extraFields).toEqual([]);
      expect(mapped.tables).toEqual([]);
    });
  });

  describe('lines', () => {
    it('maps description, quantity, unit price, amount and tax rate, with null for the unread', () => {
      const { lines } = businessPartnerPortalAzureMapInvoiceResult(fullInvoice(), []);

      expect(lines).toEqual([
        {
          description: 'Fictitious service A',
          quantity: 2,
          unitPrice: 30.125,
          amount: 60.25,
          taxRate: 0,
        },
        {
          description: 'Fictitious service B',
          quantity: 1,
          unitPrice: 40.205,
          amount: 40.205,
          taxRate: null,
        },
      ]);
    });

    it('keeps every unread line field as null, never a default', () => {
      const result = fullInvoice();
      result.documents![0]!.fields!.Items = { valueArray: [item({})] };

      expect(businessPartnerPortalAzureMapInvoiceResult(result, []).lines).toEqual([
        { description: null, quantity: null, unitPrice: null, amount: null, taxRate: null },
      ]);
    });
  });

  describe('taxes', () => {
    it('maps a two-rate breakdown with a null taxable amount (Azure never sends NetAmount)', () => {
      const { taxes } = businessPartnerPortalAzureMapInvoiceResult(fullInvoice(), []);

      expect(taxes).toEqual([
        { rate: 21, taxableAmount: null, taxAmount: 16.125 },
        { rate: 10, taxableAmount: null, taxAmount: 5.0125 },
      ]);
    });

    it.each([
      ['21%', 21],
      ['21%:', 21],
      ['0%[1]', 0],
      ['21,00 %', 21],
      ['n/a', null],
    ])('parses the rate text %j from its leading number as %j', (rateText, expected) => {
      const result = fullInvoice();
      result.documents![0]!.fields!.TaxDetails = {
        valueArray: [item({ Rate: text(rateText), Amount: money(5) })],
      };

      expect(businessPartnerPortalAzureMapInvoiceResult(result, []).taxes[0]!.rate).toBe(expected);
    });

    it('returns a null rate for an entry without Rate, keeping its amount', () => {
      const result = fullInvoice();
      result.documents![0]!.fields!.TaxDetails = { valueArray: [item({ Amount: money(5) })] };

      expect(businessPartnerPortalAzureMapInvoiceResult(result, []).taxes).toEqual([
        { rate: null, taxableAmount: null, taxAmount: 5 },
      ]);
    });
  });

  describe('extra fields', () => {
    const withExtras = (): BusinessPartnerPortalAzureAnalyzeResult => {
      const result = fullInvoice();
      // Deliberately NOT in the request order below.
      result.documents![0]!.fields!.Fabricated = { content: 'ZX-99', confidence: 0.31 };
      result.documents![0]!.fields!.ReservationNumber = { content: 'R-4567', confidence: 0.96 };
      result.documents![0]!.fields!.Missing = { confidence: 0 };
      return result;
    };

    it('returns the requested fields with content in request order, at any confidence, and omits the empty one', () => {
      const { extraFields } = businessPartnerPortalAzureMapInvoiceResult(withExtras(), [
        'ReservationNumber',
        'Missing',
        'Fabricated',
      ]);

      expect(extraFields).toEqual([
        { name: 'ReservationNumber', value: 'R-4567', confidence: 0.96 },
        { name: 'Fabricated', value: 'ZX-99', confidence: 0.31 },
      ]);
    });

    it('omits a field whose content is blank', () => {
      const result = withExtras();
      result.documents![0]!.fields!.ReservationNumber = { content: '  ', confidence: 0.5 };

      expect(
        businessPartnerPortalAzureMapInvoiceResult(result, ['ReservationNumber']).extraFields,
      ).toEqual([]);
    });

    it('does not return fields that were not requested', () => {
      expect(businessPartnerPortalAzureMapInvoiceResult(withExtras(), []).extraFields).toEqual([]);
    });
  });

  describe('tables', () => {
    it('returns a table spanning two pages in neutral form', () => {
      const result: BusinessPartnerPortalAzureAnalyzeResult = {
        tables: [
          {
            columnCount: 3,
            boundingRegions: [{ pageNumber: 2 }, { pageNumber: 1 }, { pageNumber: 1 }],
            // Cells out of order on purpose: the column index decides the position.
            cells: [
              { kind: 'columnHeader', rowIndex: 0, columnIndex: 1, content: 'Locator' },
              { kind: 'columnHeader', rowIndex: 0, columnIndex: 0, content: 'Item' },
              { kind: 'content', rowIndex: 1, columnIndex: 2, content: 'Z-1' },
              { kind: 'content', rowIndex: 1, columnIndex: 0, content: 'A' },
            ],
          },
        ],
      };

      expect(businessPartnerPortalAzureMapInvoiceResult(result, []).tables).toEqual([
        {
          pageNumbers: [1, 2],
          columnCount: 3,
          rows: [
            { isHeader: true, cells: ['Item', 'Locator', ''] },
            { isHeader: false, cells: ['A', '', 'Z-1'] },
          ],
        },
      ]);
    });

    it('reports no pages for a table without bounding regions', () => {
      const result: BusinessPartnerPortalAzureAnalyzeResult = {
        tables: [{ columnCount: 1, cells: [{ rowIndex: 0, columnIndex: 0, content: 'only' }] }],
      };

      expect(businessPartnerPortalAzureMapInvoiceResult(result, []).tables[0]!.pageNumbers).toEqual(
        [],
      );
    });
  });
});
