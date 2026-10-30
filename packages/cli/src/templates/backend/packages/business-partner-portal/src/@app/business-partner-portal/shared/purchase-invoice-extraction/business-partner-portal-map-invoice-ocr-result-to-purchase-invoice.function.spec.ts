import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice } from './business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';

const NO_HEADER_CONFIDENCE = {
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
};
const NO_LINE_CONFIDENCE = {
  description: null,
  quantity: null,
  unitPrice: null,
  amount: null,
  taxRate: null,
};
const NO_TAX_CONFIDENCE = { rate: null, taxableAmount: null, taxAmount: null };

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
    confidence: NO_HEADER_CONFIDENCE,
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
        totalAmountTolerance: 0.01,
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
            confidence: NO_HEADER_CONFIDENCE,
          },
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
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
          { legalEntityId: null, totalAmountTolerance: 0.01 },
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
        totalAmountTolerance: 0.01,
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
            {
              description: 'Widget',
              quantity: 2,
              unitPrice: 10,
              amount: 20,
              taxRate: 21,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'Service',
              quantity: 1,
              unitPrice: 80,
              amount: 80,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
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
            {
              description: null,
              quantity: null,
              unitPrice: null,
              amount: null,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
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
            {
              description: 'Bulk',
              quantity: 3,
              unitPrice: 3.333,
              amount: 10.5,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].position).toMatchObject({ subtotal: 10, positionTotal: 10.5 });
    });

    it('takes the subtotal from the printed amount when quantity or unit price is missing', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            {
              description: 'Lump sum',
              quantity: null,
              unitPrice: null,
              amount: 55,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].position).toMatchObject({ subtotal: 55, positionTotal: 55 });
    });

    it('truncates a description longer than the column to its 510 characters', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            {
              description: 'x'.repeat(600),
              quantity: 1,
              unitPrice: 1,
              amount: 1,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].position.description).toHaveLength(510);
    });

    it('keeps a 0% rate as a tax row: the invoice printed it', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            {
              description: 'Exempt',
              quantity: 1,
              unitPrice: 5,
              amount: 5,
              taxRate: 0,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].taxes).toEqual([{ percentage: 0 }]);
    });
  });

  describe('review flags and extraction snapshot', () => {
    const withLinesAndTaxes = () =>
      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            {
              description: 'Widget',
              quantity: 2,
              unitPrice: 10,
              amount: 20,
              taxRate: 21,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'Service',
              quantity: 1,
              unitPrice: 80,
              amount: 80,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
          taxes: [{ rate: 21, taxableAmount: 20, taxAmount: 4.2, confidence: NO_TAX_CONFIDENCE }],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01 },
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
          confidence: expect.any(Object),
        },
        positions: [
          {
            position: mapped.positions[0].position,
            taxes: [{ percentage: 21, confidence: { percentage: null } }],
            confidence: expect.any(Object),
          },
          {
            position: mapped.positions[1].position,
            taxes: [],
            confidence: expect.any(Object),
          },
        ],
        taxBreakdowns: [expect.objectContaining(mapped.taxBreakdowns[0])],
        extraFields: [],
      });
      expect(mapped.header.extractedData.positions).toHaveLength(2);
      expect(mapped.header.extractedData.positions[0].taxes).toEqual([
        { percentage: 21, confidence: { percentage: null } },
      ]);
      expect(mapped.header.extractedData.taxBreakdowns).toEqual([
        {
          percentage: 21,
          base: 20,
          amount: 4.2,
          confidence: { percentage: null, base: null, amount: null },
        },
      ]);
    });

    it('stores every OCR extra field with its name, value and confidence', () => {
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          extraFields: [
            { name: 'agencyCode', value: 'MAD01', confidence: 0.42 },
            { name: 'locator', value: 'XK29QZ', confidence: 0.9 },
          ],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01 },
      );

      expect(mapped.header.extractedData.extraFields).toEqual([
        { name: 'agencyCode', value: 'MAD01', confidence: 0.42 },
        { name: 'locator', value: 'XK29QZ', confidence: 0.9 },
      ]);
    });

    it('leaves out the extra fields of an ENCRYPTED definition: the snapshot is plaintext', () => {
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          extraFields: [
            { name: 'agencyCode', value: 'MAD01', confidence: 0.42 },
            { name: 'taxSecret', value: 'S-123', confidence: 0.9 },
          ],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01, encryptedFieldKeys: ['taxSecret'] },
      );

      expect(mapped.header.extractedData.extraFields).toEqual([
        { name: 'agencyCode', value: 'MAD01', confidence: 0.42 },
      ]);
    });

    it('stores an empty extraFields list when the OCR returned none', () => {
      expect(withLinesAndTaxes().header.extractedData.extraFields).toEqual([]);
    });

    it('does not nest the snapshot or the flag inside the snapshot header', () => {
      const { extractedData } = withLinesAndTaxes().header;

      expect(extractedData.header).not.toHaveProperty('extractedData');
      expect(extractedData.header).not.toHaveProperty('hasManualTaxAmounts');
    });
  });

  describe('line amounts printed with the tax included', () => {
    // NOVOTEL 2026/000001: lines add up to the total (261.00), subtotal 237.27, tax 23.73 (VAT 10 %).
    const novotel = (taxRate: number | null, tolerance = 0.01) =>
      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: {
            ...ocrResult().header,
            subtotal: 237.27,
            totalTax: 23.73,
            total: 261,
          },
          lines: [
            {
              description: 'Room',
              quantity: 2,
              unitPrice: 55,
              amount: 110,
              taxRate,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'Breakfast',
              quantity: null,
              unitPrice: null,
              amount: 88,
              taxRate,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'Parking',
              quantity: null,
              unitPrice: null,
              amount: 63,
              taxRate,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
          taxes: [
            { rate: 10, taxableAmount: 237.27, taxAmount: 23.73, confidence: NO_TAX_CONFIDENCE },
          ],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: tolerance },
      );

    it('stores the net amount in positionTotal and in the snapshot positions, with the line percentage', () => {
      const mapped = novotel(10);
      const totals = (positions: { position: { positionTotal: number } }[]) =>
        positions.map(({ position }) => position.positionTotal);

      expect(totals(mapped.positions)).toEqual([100, 80, 57.27]);
      expect(totals(mapped.header.extractedData.positions)).toEqual([100, 80, 57.27]);
    });

    it('converts proportionally when the lines carry no percentage', () => {
      const mapped = novotel(null);

      expect(mapped.positions.map(({ position }) => position.positionTotal)).toEqual([
        100, 80, 57.27,
      ]);
    });

    it('leaves the header amounts and the tax breakdown as read', () => {
      const mapped = novotel(10);

      expect(mapped.header).toMatchObject({ subtotal: 237.27, taxAmount: 23.73, totalAmount: 261 });
      expect(mapped.taxBreakdowns).toEqual([{ percentage: 10, base: 237.27, amount: 23.73 }]);
    });

    it('reports the conversion with the amounts before and after, per position', () => {
      expect(novotel(10).lineAmountsConversion).toEqual({
        subtotal: 237.27,
        total: 261,
        tolerance: 0.01,
        lines: [
          { positionNumber: 1, before: 110, after: 100 },
          { positionNumber: 2, before: 88, after: 80 },
          { positionNumber: 3, before: 63, after: 57.27 },
        ],
      });
    });

    it('reports a null amount of a line as null before and after', () => {
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 200, total: 220 },
          lines: [
            {
              description: 'A',
              quantity: null,
              unitPrice: null,
              amount: 110,
              taxRate: 10,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'B',
              quantity: null,
              unitPrice: null,
              amount: null,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'C',
              quantity: null,
              unitPrice: null,
              amount: 110,
              taxRate: 10,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(mapped.lineAmountsConversion?.lines[1]).toEqual({
        positionNumber: 2,
        before: null,
        after: null,
      });
    });

    it('reads the lines as net when they add up to the subtotal, and reports no conversion', () => {
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            {
              description: 'A',
              quantity: null,
              unitPrice: null,
              amount: 20,
              taxRate: 21,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'B',
              quantity: null,
              unitPrice: null,
              amount: 80,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(mapped.positions.map(({ position }) => position.positionTotal)).toEqual([20, 80]);
      expect(mapped.lineAmountsConversion).toBeNull();
    });

    it('keeps the amounts as read and reports no conversion when the lines add up to neither', () => {
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          lines: [
            {
              description: 'A',
              quantity: null,
              unitPrice: null,
              amount: 50,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'B',
              quantity: null,
              unitPrice: null,
              amount: 30,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(mapped.positions.map(({ position }) => position.positionTotal)).toEqual([50, 30]);
      expect(
        mapped.header.extractedData.positions.map(({ position }) => position.positionTotal),
      ).toEqual([50, 30]);
      expect(mapped.lineAmountsConversion).toBeNull();
    });

    it('matches the totals within the tolerance it receives', () => {
      const lines = [
        {
          description: 'A',
          quantity: null,
          unitPrice: null,
          amount: 110,
          taxRate: 10,
          confidence: NO_LINE_CONFIDENCE,
        },
        {
          description: 'B',
          quantity: null,
          unitPrice: null,
          amount: 110,
          taxRate: 10,
          confidence: NO_LINE_CONFIDENCE,
        },
      ];
      const withTolerance = (totalAmountTolerance: number) =>
        businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
          ocrResult({ header: { ...ocrResult().header, subtotal: 200, total: 220.04 }, lines }),
          { legalEntityId: 'le-1', totalAmountTolerance },
        );

      expect(withTolerance(0.05).lineAmountsConversion).not.toBeNull();
      expect(withTolerance(0.01).lineAmountsConversion).toBeNull();
    });

    it('does not touch the OCR result it maps', () => {
      const result = ocrResult({
        header: { ...ocrResult().header, subtotal: 200, total: 220 },
        lines: [
          {
            description: 'A',
            quantity: null,
            unitPrice: null,
            amount: 220,
            taxRate: 10,
            confidence: NO_LINE_CONFIDENCE,
          },
        ],
      });
      const before = structuredClone(result);

      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(result, {
        legalEntityId: null,
        totalAmountTolerance: 0.01,
      });

      expect(result).toEqual(before);
    });
  });

  describe('deduced tax rate of the breakdown', () => {
    // NOVOTEL 2026/000001 as Azure read it: the breakdown has only the tax amount.
    const deduction = {
      percentage: 10,
      subtotal: 237.27,
      taxAmount: 23.73,
      total: 261,
      tolerance: 0.01,
    };
    const novotel = (
      lines: BusinessPartnerPortalInvoiceOcrResult['lines'],
      taxRateDeduction: typeof deduction | null = deduction,
    ) =>
      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 237.27, totalTax: 23.73, total: 261 },
          lines,
          taxes: [
            { rate: null, taxableAmount: null, taxAmount: 23.73, confidence: NO_TAX_CONFIDENCE },
          ],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01, taxRateDeduction },
      );
    const inclusiveLines = [
      {
        description: 'Room',
        quantity: null,
        unitPrice: null,
        amount: 110,
        taxRate: null,
        confidence: NO_LINE_CONFIDENCE,
      },
      {
        description: 'Breakfast',
        quantity: null,
        unitPrice: null,
        amount: 88,
        taxRate: null,
        confidence: NO_LINE_CONFIDENCE,
      },
      {
        description: 'Parking',
        quantity: null,
        unitPrice: null,
        amount: 63,
        taxRate: 10,
        confidence: NO_LINE_CONFIDENCE,
      },
    ];

    it('completes the breakdown row with the subtotal as base and the deduced percentage', () => {
      const mapped = novotel(inclusiveLines);

      expect(mapped.taxBreakdowns).toEqual([{ percentage: 10, base: 237.27, amount: 23.73 }]);
      expect(mapped.header.extractedData.taxBreakdowns).toEqual([
        {
          ...mapped.taxBreakdowns[0],
          confidence: { percentage: null, base: null, amount: null },
        },
      ]);
    });

    it('gives the lines without percentage a tax when the lines were tax inclusive', () => {
      const mapped = novotel(inclusiveLines);

      expect(mapped.lineAmountsConversion).not.toBeNull();
      expect(mapped.positions.map(({ taxes }) => taxes)).toEqual([
        [{ percentage: 10 }],
        [{ percentage: 10 }],
        [{ percentage: 10 }],
      ]);
      expect(mapped.header.extractedData.positions.map(({ taxes }) => taxes)).toEqual(
        mapped.positions.map(({ taxes }) =>
          taxes.map((tax) => ({ ...tax, confidence: { percentage: null } })),
        ),
      );
    });

    it('keeps the percentage a line already read, even when the deduced one differs', () => {
      // The lines add up to the total (121 + 140 = 261), so the reading is tax inclusive and the
      // deduced 10 % reaches only the line without a percentage.
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 215.7, totalTax: 45.3, total: 261 },
          lines: [
            {
              description: 'A',
              quantity: null,
              unitPrice: null,
              amount: 121,
              taxRate: 21,
              confidence: NO_LINE_CONFIDENCE,
            },
            {
              description: 'B',
              quantity: null,
              unitPrice: null,
              amount: 140,
              taxRate: null,
              confidence: NO_LINE_CONFIDENCE,
            },
          ],
          taxes: [
            { rate: null, taxableAmount: null, taxAmount: 23.73, confidence: NO_TAX_CONFIDENCE },
          ],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 5, taxRateDeduction: deduction },
      );

      expect(mapped.lineAmountsConversion).not.toBeNull();
      expect(mapped.positions.map(({ taxes }) => taxes)).toEqual([
        [{ percentage: 21 }],
        [{ percentage: 10 }],
      ]);
    });

    it('leaves the lines without tax when they were read as net', () => {
      const mapped = novotel([
        {
          description: 'Room',
          quantity: null,
          unitPrice: null,
          amount: 237.27,
          taxRate: null,
          confidence: NO_LINE_CONFIDENCE,
        },
      ]);

      expect(mapped.lineAmountsConversion).toBeNull();
      expect(mapped.positions[0].taxes).toEqual([]);
      expect(mapped.taxBreakdowns).toEqual([{ percentage: 10, base: 237.27, amount: 23.73 }]);
    });

    it('changes nothing without a deduction', () => {
      const mapped = novotel(inclusiveLines, null);

      expect(mapped.taxBreakdowns).toEqual([{ percentage: null, base: null, amount: 23.73 }]);
      expect(mapped.positions.map(({ taxes }) => taxes)).toEqual([[], [], [{ percentage: 10 }]]);
    });

    it('does not touch the OCR result it maps', () => {
      const result = ocrResult({
        lines: inclusiveLines,
        taxes: [
          { rate: null, taxableAmount: null, taxAmount: 23.73, confidence: NO_TAX_CONFIDENCE },
        ],
      });
      const before = structuredClone(result);

      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(result, {
        legalEntityId: null,
        totalAmountTolerance: 0.01,
        taxRateDeduction: deduction,
      });

      expect(result).toEqual(before);
    });
  });

  describe('field confidence', () => {
    // Every OCR field has its own confidence, so a test fails when a key takes the confidence of
    // another field or when a value that is not copied from the OCR does not get null.
    const headerConfidence = {
      supplierTaxId: 0.11,
      supplierName: 0.12,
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
    };
    const lineConfidence = {
      description: 0.31,
      quantity: 0.32,
      unitPrice: 0.33,
      amount: 0.34,
      taxRate: 0.35,
    };
    const taxConfidence = { rate: 0.41, taxableAmount: 0.42, taxAmount: 0.43 };

    const address = {
      addressLine1: '1 Fictitious Street',
      addressLine2: null,
      city: 'Madrid',
      postalCode: '28001',
      province: 'Madrid',
      country: 'ES',
    };
    const line = (
      overrides: Partial<BusinessPartnerPortalInvoiceOcrResult['lines'][number]> = {},
    ): BusinessPartnerPortalInvoiceOcrResult['lines'][number] => ({
      description: 'Widget',
      quantity: 2,
      unitPrice: 10,
      amount: 20,
      taxRate: 21,
      confidence: lineConfidence,
      ...overrides,
    });
    const tax = (
      overrides: Partial<BusinessPartnerPortalInvoiceOcrResult['taxes'][number]> = {},
    ): BusinessPartnerPortalInvoiceOcrResult['taxes'][number] => ({
      rate: 21,
      taxableAmount: 100,
      taxAmount: 21,
      confidence: taxConfidence,
      ...overrides,
    });
    const map = (
      overrides: Partial<BusinessPartnerPortalInvoiceOcrResult> = {},
      taxRateDeduction: Parameters<
        typeof businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice
      >[1]['taxRateDeduction'] = null,
    ) =>
      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: {
            ...ocrResult().header,
            supplierAddress: address,
            confidence: headerConfidence,
          },
          lines: [line(), line({ description: 'Service', amount: 80, taxRate: null })],
          taxes: [tax()],
          ...overrides,
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01, taxRateDeduction },
      );

    it('stores the header confidence per Aurora key, with the address columns taking the one of the address', () => {
      expect(map().header.extractedData.header.confidence).toEqual({
        supplierLegalName: 0.12,
        supplierTin: 0.11,
        supplierAddressLine1: 0.13,
        supplierAddressLine2: null,
        supplierCity: 0.13,
        supplierPostalCode: 0.13,
        supplierProvince: 0.13,
        supplierCountryCode: 0.13,
        legalEntityTin: 0.14,
        supplierInvoiceNumber: 0.15,
        invoiceDate: 0.16,
        dueDate: 0.17,
        currencyCode: 0.19,
        subtotal: 0.21,
        taxAmount: 0.22,
        totalAmount: 0.23,
        discountAmount: null,
        paidAmount: null,
        legalEntityId: null,
      });
    });

    it('gives the country column no confidence when the country is not an alpha-2 code', () => {
      const mapped = map({
        header: {
          ...ocrResult().header,
          supplierAddress: { ...address, country: 'Spain' },
          confidence: headerConfidence,
        },
      });
      const { header } = mapped.header.extractedData;

      expect(header.supplierCountryCode).toBeNull();
      expect(header.confidence.supplierCountryCode).toBeNull();
      expect(header.confidence.supplierCity).toBe(0.13);
    });

    it('gives every address column no confidence when the OCR read no address', () => {
      const mapped = map({
        header: {
          ...ocrResult().header,
          confidence: { ...headerConfidence, supplierAddress: null },
        },
      });
      const { confidence } = mapped.header.extractedData.header;

      expect(confidence.supplierAddressLine1).toBeNull();
      expect(confidence.supplierCity).toBeNull();
      expect(confidence.supplierCountryCode).toBeNull();
    });

    it('copies a null OCR confidence as null', () => {
      const mapped = map({
        header: {
          ...ocrResult().header,
          supplierAddress: address,
          confidence: { ...headerConfidence, invoiceNumber: null },
        },
      });

      expect(mapped.header.extractedData.header.confidence.supplierInvoiceNumber).toBeNull();
    });

    describe('positions', () => {
      it('stores the position confidence per Aurora key, null for what is set and not read', () => {
        const [first] = map().header.extractedData.positions;

        expect(first!.confidence).toEqual({
          positionNumber: null,
          description: 0.31,
          quantity: 0.32,
          unitPrice: 0.33,
          discountPercent: null,
          discountAmount: null,
          subtotal: null,
          positionTotal: 0.34,
        });
      });

      it('takes the subtotal confidence from the printed amount when it stands in for quantity x unit price', () => {
        const mapped = map({
          lines: [line({ quantity: null, unitPrice: null, amount: 100 })],
        });

        expect(mapped.header.extractedData.positions[0]!.confidence.subtotal).toBe(0.34);
      });

      it('gives the position total the amount confidence when the amounts add up to neither total', () => {
        const mapped = map({
          lines: [line({ amount: 50 }), line({ amount: 30 })],
        });

        expect(mapped.lineAmountsConversion).toBeNull();
        expect(
          mapped.header.extractedData.positions.map(({ confidence }) => confidence.positionTotal),
        ).toEqual([0.34, 0.34]);
      });

      it('gives the position total no confidence when the tax-inclusive reading converted it', () => {
        const mapped = map({
          lines: [line({ amount: 60.5 }), line({ amount: 60.5 })],
        });

        expect(mapped.lineAmountsConversion).not.toBeNull();
        expect(
          mapped.header.extractedData.positions.map(({ confidence }) => confidence.positionTotal),
        ).toEqual([null, null]);
      });

      it('stores the confidence of the percentage of a position tax: the line rate, or null when deduced', () => {
        const deduction = {
          percentage: 10,
          subtotal: 100,
          taxAmount: 21,
          total: 121,
          tolerance: 0.01,
        };
        const mapped = map(
          { lines: [line({ amount: 60.5 }), line({ amount: 60.5, taxRate: null })] },
          deduction,
        );
        const [fromLine, deduced] = mapped.header.extractedData.positions;

        expect(fromLine!.taxes).toEqual([{ percentage: 21, confidence: { percentage: 0.35 } }]);
        expect(deduced!.taxes).toEqual([{ percentage: 10, confidence: { percentage: null } }]);
      });
    });

    describe('tax breakdowns', () => {
      it('stores the breakdown confidence per Aurora key from what the OCR read', () => {
        expect(map().header.extractedData.taxBreakdowns).toEqual([
          {
            percentage: 21,
            base: 100,
            amount: 21,
            confidence: { percentage: 0.41, base: 0.42, amount: 0.43 },
          },
        ]);
      });

      it('gives the deduced percentage and base no confidence and keeps the one of the amount', () => {
        const mapped = map(
          { taxes: [tax({ rate: null, taxableAmount: null })] },
          { percentage: 10, subtotal: 100, taxAmount: 21, total: 121, tolerance: 0.01 },
        );

        expect(mapped.header.extractedData.taxBreakdowns).toEqual([
          {
            percentage: 10,
            base: 100,
            amount: 21,
            confidence: { percentage: null, base: null, amount: 0.43 },
          },
        ]);
      });
    });

    it('gives each position and each breakdown the confidence of its own source', () => {
      const secondLineConfidence = {
        description: 0.51,
        quantity: 0.52,
        unitPrice: 0.53,
        amount: 0.54,
        taxRate: 0.55,
      };
      const mapped = map({
        lines: [
          line({ amount: 50, taxRate: 21 }),
          line({ amount: 30, taxRate: 10, confidence: secondLineConfidence }),
        ],
        taxes: [
          tax(),
          tax({
            rate: 10,
            taxableAmount: 30,
            taxAmount: 3,
            confidence: { rate: 0.61, taxableAmount: 0.62, taxAmount: 0.63 },
          }),
        ],
      });
      const { positions, taxBreakdowns } = mapped.header.extractedData;

      expect(positions[0]!.confidence).toMatchObject({ description: 0.31, positionTotal: 0.34 });
      expect(positions[1]!.confidence).toMatchObject({ description: 0.51, positionTotal: 0.54 });
      expect(positions.map(({ taxes }) => taxes[0]!.confidence.percentage)).toEqual([0.35, 0.55]);
      expect(taxBreakdowns.map(({ confidence }) => confidence)).toEqual([
        { percentage: 0.41, base: 0.42, amount: 0.43 },
        { percentage: 0.61, base: 0.62, amount: 0.63 },
      ]);
    });

    it('leaves the invoice rows without a confidence key: they are inserted as they are', () => {
      const mapped = map({
        lines: [line({ amount: 60.5 }), line({ amount: 60.5, taxRate: null })],
      });

      expect(mapped.header).not.toHaveProperty('confidence');
      for (const { position, taxes } of mapped.positions) {
        expect(position).not.toHaveProperty('confidence');
        for (const positionTax of taxes) {
          expect(positionTax).not.toHaveProperty('confidence');
        }
      }
      for (const breakdown of mapped.taxBreakdowns) {
        expect(breakdown).not.toHaveProperty('confidence');
      }
    });
  });

  describe('tax breakdown', () => {
    it('maps rate, taxable base and tax amount as printed, with no catalogue match', () => {
      const { taxBreakdowns } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          taxes: [
            { rate: 21, taxableAmount: 100, taxAmount: 21, confidence: NO_TAX_CONFIDENCE },
            { rate: null, taxableAmount: null, taxAmount: null, confidence: NO_TAX_CONFIDENCE },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(taxBreakdowns).toEqual([
        { percentage: 21, base: 100, amount: 21 },
        { percentage: null, base: null, amount: null },
      ]);
    });
  });
});
