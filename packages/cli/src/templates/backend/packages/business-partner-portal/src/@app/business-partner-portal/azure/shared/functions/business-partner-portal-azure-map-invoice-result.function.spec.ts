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
      const { header } = businessPartnerPortalAzureMapInvoiceResult(fullInvoice(), [], null);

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
        confidence: {
          supplierTaxId: 0.9,
          supplierName: 0.9,
          supplierAddress: null,
          customerTaxId: 0.9,
          invoiceNumber: 0.9,
          invoiceDate: 0.9,
          dueDate: 0.9,
          paymentTerms: 0.9,
          currencyCode: 0.9,
          subtotal: 0.9,
          totalTax: 0.9,
          total: 0.9,
        },
      });
    });

    it('falls back to the InvoiceTotal currency code when CurrencyCode is absent', () => {
      const result = fullInvoice();
      delete result.documents![0]!.fields!.CurrencyCode;
      result.documents![0]!.fields!.InvoiceTotal = money(121, 'USD');

      expect(businessPartnerPortalAzureMapInvoiceResult(result, [], null).header.currencyCode).toBe(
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
          businessPartnerPortalAzureMapInvoiceResult(result, [], null).header.supplierAddress,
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
          businessPartnerPortalAzureMapInvoiceResult(result, [], null).header.supplierAddress,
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
        const { header } = businessPartnerPortalAzureMapInvoiceResult(fullInvoice(), [], null);

        expect(header.supplierAddress).toBeNull();
        expect(header.invoiceNumber).toBe('FCT-0001');
      });
    });

    it('keeps a field the provider did not read as null and the rest intact', () => {
      const result = fullInvoice();
      delete result.documents![0]!.fields!.VendorTaxId;

      const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(header.supplierTaxId).toBeNull();
      expect(header.invoiceNumber).toBe('FCT-0001');
      expect(header.total).toBe(121.5506);
    });

    describe('supplier tax id taken from the document text', () => {
      // Footer of invoice 9c049df4: Azure read no VendorTaxId, the customer's id was read.
      const footerContent =
        'Cliente CIF: A84523505 ... CONVENCIÓN 2000, S.L. - C.I.F.B82597345 - Paseo Reina Cristina, 9';

      const withoutVendorTaxId = (
        content: string | undefined,
        customerTaxId = 'A84523505',
      ): BusinessPartnerPortalAzureAnalyzeResult => {
        const result = fullInvoice();
        delete result.documents![0]!.fields!.VendorTaxId;
        result.documents![0]!.fields!.CustomerTaxId = text(customerTaxId);
        result.content = content;

        return result;
      };

      it('takes the only id that is not the customer one, with a null confidence', () => {
        const { header } = businessPartnerPortalAzureMapInvoiceResult(
          withoutVendorTaxId(footerContent),
          [],
          null,
        );

        expect(header.supplierTaxId).toBe('B82597345');
        expect(header.confidence.supplierTaxId).toBeNull();
      });

      it('never takes the customer id as the supplier one, with or without the ES prefix', () => {
        const only = 'Cliente CIF: A84523505';

        expect(
          businessPartnerPortalAzureMapInvoiceResult(withoutVendorTaxId(only), [], null).header
            .supplierTaxId,
        ).toBeNull();
        expect(
          businessPartnerPortalAzureMapInvoiceResult(
            withoutVendorTaxId(only, 'ESA84523505'),
            [],
            null,
          ).header.supplierTaxId,
        ).toBeNull();
      });

      it('stays null when the text has no tax id', () => {
        const { header } = businessPartnerPortalAzureMapInvoiceResult(
          withoutVendorTaxId('Factura 2026/0001'),
          [],
          null,
        );

        expect(header.supplierTaxId).toBeNull();
        expect(header.confidence.supplierTaxId).toBeNull();
      });

      it('stays null when two ids remain after discarding the customer one', () => {
        const { header } = businessPartnerPortalAzureMapInvoiceResult(
          withoutVendorTaxId(`${footerContent} Matriz CIF A12345674`),
          [],
          null,
        );

        expect(header.supplierTaxId).toBeNull();
      });

      it('discards the legal entity tin and takes the supplier id, with a null confidence', () => {
        // Invoice 2026/000312: no VendorTaxId nor CustomerTaxId; the text carries both CIFs.
        const result = fullInvoice();
        delete result.documents![0]!.fields!.VendorTaxId;
        delete result.documents![0]!.fields!.CustomerTaxId;
        result.content = 'Español S.A.\nA84523505\nESA28047884\nC/ VILLAMARÍ Nº 110';

        const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], 'A84523505');

        expect(header.supplierTaxId).toBe('A28047884');
        expect(header.confidence.supplierTaxId).toBeNull();
      });

      it('stays null when the legal entity tin is unknown and two ids remain', () => {
        const result = fullInvoice();
        delete result.documents![0]!.fields!.VendorTaxId;
        delete result.documents![0]!.fields!.CustomerTaxId;
        result.content = 'Español S.A.\nA84523505\nESA28047884';

        const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

        expect(header.supplierTaxId).toBeNull();
      });

      it('does not consult the text when VendorTaxId was read, whatever the legal entity tin', () => {
        const result = fullInvoice();
        result.content = 'A84523505\nESA28047884';

        const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], 'A84523505');

        expect(header.supplierTaxId).toBe('XX00000001');
        expect(header.confidence.supplierTaxId).toBe(0.9);
      });

      it('ignores the text when VendorTaxId has a value', () => {
        const result = fullInvoice();
        result.content = 'Pie C.I.F.B82597345';

        const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

        expect(header.supplierTaxId).toBe('XX00000001');
        expect(header.confidence.supplierTaxId).toBe(0.9);
      });
    });

    it('returns null everywhere, and empty collections, for an empty analysis', () => {
      const mapped = businessPartnerPortalAzureMapInvoiceResult({}, ['Anything'], null);

      const { confidence, ...headerValues } = mapped.header;

      expect(Object.values(headerValues).every((value) => value === null)).toBe(true);
      expect(Object.values(confidence).every((value) => value === null)).toBe(true);
      expect(mapped.lines).toEqual([]);
      expect(mapped.taxes).toEqual([]);
      expect(mapped.extraFields).toEqual([]);
      expect(mapped.tables).toEqual([]);
    });
  });

  describe('lines', () => {
    it('maps description, quantity, unit price, amount and tax rate, with null for the unread', () => {
      const { lines } = businessPartnerPortalAzureMapInvoiceResult(fullInvoice(), [], null);

      expect(lines).toEqual([
        {
          description: 'Fictitious service A',
          quantity: 2,
          unitPrice: 30.125,
          amount: 60.25,
          taxRate: 0,
          confidence: {
            description: 0.9,
            quantity: 0.9,
            unitPrice: 0.9,
            amount: 0.9,
            taxRate: 0.9,
          },
        },
        {
          description: 'Fictitious service B',
          quantity: 1,
          unitPrice: 40.205,
          amount: 40.205,
          taxRate: null,
          confidence: {
            description: 0.9,
            quantity: 0.9,
            unitPrice: 0.9,
            amount: 0.9,
            taxRate: null,
          },
        },
      ]);
    });

    it('keeps every unread line field as null, never a default', () => {
      const result = fullInvoice();
      result.documents![0]!.fields!.Items = { valueArray: [item({})] };

      expect(businessPartnerPortalAzureMapInvoiceResult(result, [], null).lines).toEqual([
        {
          description: null,
          quantity: null,
          unitPrice: null,
          amount: null,
          taxRate: null,
          confidence: {
            description: null,
            quantity: null,
            unitPrice: null,
            amount: null,
            taxRate: null,
          },
        },
      ]);
    });
  });

  describe('taxes', () => {
    it('maps a two-rate breakdown with a null taxable amount (Azure never sends NetAmount)', () => {
      const { taxes } = businessPartnerPortalAzureMapInvoiceResult(fullInvoice(), [], null);

      expect(taxes).toEqual([
        {
          rate: 21,
          taxableAmount: null,
          taxAmount: 16.125,
          confidence: { rate: 0.9, taxableAmount: null, taxAmount: 0.9 },
        },
        {
          rate: 10,
          taxableAmount: null,
          taxAmount: 5.0125,
          confidence: { rate: 0.9, taxableAmount: null, taxAmount: 0.9 },
        },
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

      expect(businessPartnerPortalAzureMapInvoiceResult(result, [], null).taxes[0]!.rate).toBe(
        expected,
      );
    });

    it('returns a null rate for an entry without Rate, keeping its amount', () => {
      const result = fullInvoice();
      result.documents![0]!.fields!.TaxDetails = { valueArray: [item({ Amount: money(5) })] };

      expect(businessPartnerPortalAzureMapInvoiceResult(result, [], null).taxes).toEqual([
        {
          rate: null,
          taxableAmount: null,
          taxAmount: 5,
          confidence: { rate: null, taxableAmount: null, taxAmount: 0.9 },
        },
      ]);
    });
  });

  describe('field confidence', () => {
    // Each field gets its own confidence, so a test fails when the adapter copies the confidence
    // of another field, rounds it, or fills a default.
    const withConfidence = (
      field: BusinessPartnerPortalAzureField,
      confidence: number,
    ): BusinessPartnerPortalAzureField => ({ ...field, confidence });

    const distinctInvoice = (): BusinessPartnerPortalAzureAnalyzeResult => ({
      documents: [
        {
          fields: {
            VendorTaxId: withConfidence(text('XX00000001'), 0.11),
            VendorName: withConfidence(text('Fictitious Supplies Ltd'), 0.123456),
            VendorAddress: withConfidence(
              { valueAddress: { streetAddress: '1 Fictitious Street', city: 'Madrid' } },
              0.13,
            ),
            CustomerTaxId: withConfidence(text('XX00000002'), 0.14),
            InvoiceId: withConfidence(text('FCT-0001'), 0.15),
            InvoiceDate: withConfidence(date('2026-02-01'), 0.16),
            DueDate: withConfidence(date('2026-03-03'), 0.17),
            PaymentTerm: withConfidence(text('Net 30'), 0.18),
            CurrencyCode: withConfidence(text('EUR'), 0.19),
            SubTotal: withConfidence(money(100), 0.21),
            TotalTax: withConfidence(money(21), 0.22),
            InvoiceTotal: withConfidence(money(121), 0.23),
            Items: {
              valueArray: [
                item({
                  Description: withConfidence(text('Fictitious service A'), 0.31),
                  Quantity: { content: '2', valueNumber: 2, confidence: 0.32 },
                  UnitPrice: withConfidence(money(30), 0.33),
                  Amount: withConfidence(money(60), 0.34),
                  TaxRate: withConfidence(text('21%'), 0.35),
                }),
              ],
            },
            TaxDetails: {
              valueArray: [
                item({
                  Rate: withConfidence(text('21%'), 0.41),
                  Amount: withConfidence(money(12.6), 0.42),
                }),
              ],
            },
          },
        },
      ],
    });

    it('copies the confidence of each header field unrounded, with one for the whole address', () => {
      const { header } = businessPartnerPortalAzureMapInvoiceResult(distinctInvoice(), [], null);

      expect(header.confidence).toEqual({
        supplierTaxId: 0.11,
        supplierName: 0.123456,
        supplierAddress: 0.13,
        customerTaxId: 0.14,
        invoiceNumber: 0.15,
        invoiceDate: 0.16,
        dueDate: 0.17,
        paymentTerms: 0.18,
        currencyCode: 0.19,
        subtotal: 0.21,
        totalTax: 0.22,
        total: 0.23,
      });
    });

    it('takes the currency confidence from InvoiceTotal when the value falls back to it', () => {
      const result = distinctInvoice();
      delete result.documents![0]!.fields!.CurrencyCode;
      result.documents![0]!.fields!.InvoiceTotal = withConfidence(money(121, 'USD'), 0.23);

      const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(header.currencyCode).toBe('USD');
      expect(header.confidence.currencyCode).toBe(0.23);
    });

    it('gives a null currency confidence when neither source holds a currency', () => {
      const result = distinctInvoice();
      delete result.documents![0]!.fields!.CurrencyCode;
      result.documents![0]!.fields!.InvoiceTotal = withConfidence(
        { content: '121', valueCurrency: { amount: 121 } },
        0.23,
      );

      const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(header.currencyCode).toBeNull();
      expect(header.confidence.currencyCode).toBeNull();
    });

    it('gives a null address confidence when the provider read no VendorAddress', () => {
      const result = distinctInvoice();
      delete result.documents![0]!.fields!.VendorAddress;

      const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(header.supplierAddress).toBeNull();
      expect(header.confidence.supplierAddress).toBeNull();
    });

    it('gives a null confidence to a field with content but no confidence', () => {
      const result = distinctInvoice();
      result.documents![0]!.fields!.VendorTaxId = {
        content: 'XX00000001',
        valueString: 'XX00000001',
      };

      const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(header.supplierTaxId).toBe('XX00000001');
      expect(header.confidence.supplierTaxId).toBeNull();
      expect(header.confidence.supplierName).toBe(0.123456);
    });

    it('gives a null confidence to a field the provider did not read', () => {
      const result = distinctInvoice();
      delete result.documents![0]!.fields!.DueDate;

      const { header } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(header.dueDate).toBeNull();
      expect(header.confidence.dueDate).toBeNull();
    });

    it('copies the confidence of each line field, including the quantity', () => {
      const { lines } = businessPartnerPortalAzureMapInvoiceResult(distinctInvoice(), [], null);

      expect(lines[0]!.confidence).toEqual({
        description: 0.31,
        quantity: 0.32,
        unitPrice: 0.33,
        amount: 0.34,
        taxRate: 0.35,
      });
    });

    it('gives a null confidence to an unread line field', () => {
      const result = distinctInvoice();
      delete result.documents![0]!.fields!.Items!.valueArray![0]!.valueObject!.Quantity;

      const { lines } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(lines[0]!.quantity).toBeNull();
      expect(lines[0]!.confidence.quantity).toBeNull();
      expect(lines[0]!.confidence.unitPrice).toBe(0.33);
    });

    it('gives a null tax-rate confidence to a line rate that is not a number', () => {
      const result = distinctInvoice();
      result.documents![0]!.fields!.Items!.valueArray![0]!.valueObject!.TaxRate = withConfidence(
        text('n/a'),
        0.35,
      );

      const { lines } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(lines[0]!.taxRate).toBeNull();
      expect(lines[0]!.confidence.taxRate).toBeNull();
    });

    it('copies the confidence of each tax field and keeps the taxable amount null', () => {
      const { taxes } = businessPartnerPortalAzureMapInvoiceResult(distinctInvoice(), [], null);

      expect(taxes[0]!.confidence).toEqual({ rate: 0.41, taxableAmount: null, taxAmount: 0.42 });
    });

    it('gives a null rate confidence to a tax rate that is not a number', () => {
      const result = distinctInvoice();
      result.documents![0]!.fields!.TaxDetails!.valueArray![0]!.valueObject!.Rate = withConfidence(
        text('n/a'),
        0.41,
      );

      const { taxes } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(taxes[0]!.rate).toBeNull();
      expect(taxes[0]!.confidence.rate).toBeNull();
      expect(taxes[0]!.confidence.taxAmount).toBe(0.42);
    });

    it('gives each line and each tax its own confidence', () => {
      const result = distinctInvoice();
      const fields = result.documents![0]!.fields!;
      fields.Items!.valueArray!.push(
        item({
          Description: withConfidence(text('Fictitious service B'), 0.51),
          Quantity: { content: '1', valueNumber: 1, confidence: 0.52 },
          UnitPrice: withConfidence(money(40), 0.53),
          Amount: withConfidence(money(40), 0.54),
          TaxRate: withConfidence(text('10%'), 0.55),
        }),
      );
      fields.TaxDetails!.valueArray!.push(
        item({
          Rate: withConfidence(text('10%'), 0.61),
          Amount: withConfidence(money(4), 0.62),
        }),
      );

      const { lines, taxes } = businessPartnerPortalAzureMapInvoiceResult(result, [], null);

      expect(lines.map(({ confidence }) => confidence)).toEqual([
        { description: 0.31, quantity: 0.32, unitPrice: 0.33, amount: 0.34, taxRate: 0.35 },
        { description: 0.51, quantity: 0.52, unitPrice: 0.53, amount: 0.54, taxRate: 0.55 },
      ]);
      expect(taxes.map(({ confidence }) => confidence)).toEqual([
        { rate: 0.41, taxableAmount: null, taxAmount: 0.42 },
        { rate: 0.61, taxableAmount: null, taxAmount: 0.62 },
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
      const { extraFields } = businessPartnerPortalAzureMapInvoiceResult(
        withExtras(),
        ['ReservationNumber', 'Missing', 'Fabricated'],
        null,
      );

      expect(extraFields).toEqual([
        { name: 'ReservationNumber', value: 'R-4567', confidence: 0.96 },
        { name: 'Fabricated', value: 'ZX-99', confidence: 0.31 },
      ]);
    });

    it('omits a field whose content is blank', () => {
      const result = withExtras();
      result.documents![0]!.fields!.ReservationNumber = { content: '  ', confidence: 0.5 };

      expect(
        businessPartnerPortalAzureMapInvoiceResult(result, ['ReservationNumber'], null).extraFields,
      ).toEqual([]);
    });

    it('does not return fields that were not requested', () => {
      expect(
        businessPartnerPortalAzureMapInvoiceResult(withExtras(), [], null).extraFields,
      ).toEqual([]);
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

      expect(businessPartnerPortalAzureMapInvoiceResult(result, [], null).tables).toEqual([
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

      expect(
        businessPartnerPortalAzureMapInvoiceResult(result, [], null).tables[0]!.pageNumbers,
      ).toEqual([]);
    });
  });
});
