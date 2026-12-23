import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice } from './business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';

const ocrResult = (
  overrides: Partial<BusinessPartnerPortalInvoiceOcrResult> = {},
): BusinessPartnerPortalInvoiceOcrResult => ({
  classification: { isInvoice: true, needsReview: false, reviewReason: null },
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
  reading: {
    agent: 'invoice-step-one',
    version: '1.0',
    runId: 'run-1',
    model: 'claude-haiku-5-5-20260101',
  },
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
    it('stores the gross price, the printed commission and the net total of a discounted line (BR-BPP-SUPPLIER-DOCUMENT-039)', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 92.24, totalTax: 0, total: 92.24 },
          lines: [
            {
              description: 'Booking with commission',
              quantity: 1,
              unitPrice: 82.24,
              discountAmount: 15,
              discountPercent: 0,
              amount: 67.24,
              taxRate: 0,
            },
            {
              description: 'Booking without commission',
              quantity: 1,
              unitPrice: 25,
              discountAmount: 0,
              discountPercent: 0,
              amount: 25,
              taxRate: 0,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].position).toMatchObject({
        unitPrice: 82.24,
        subtotal: 82.24,
        discountAmount: 15,
        discountPercent: 0,
        positionTotal: 67.24,
      });
      expect(positions[1].position).toMatchObject({ discountAmount: 0, subtotal: 25 });
    });

    it('stores the printed percentage of a discounted line (BR-BPP-SUPPLIER-DOCUMENT-039)', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 90, totalTax: 0, total: 90 },
          lines: [
            {
              description: 'Tour',
              quantity: 2,
              unitPrice: 50,
              discountAmount: 10,
              discountPercent: 10,
              amount: 90,
              taxRate: 0,
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].position).toMatchObject({
        subtotal: 100,
        discountAmount: 10,
        discountPercent: 10,
        positionTotal: 90,
      });
    });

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
            },
            {
              description: 'Service',
              quantity: 1,
              unitPrice: 80,
              amount: 80,
              taxRate: null,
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
          taxes: [{ percentage: 21, amount: 4.2 }],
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
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].position).toMatchObject({ subtotal: 9.999, positionTotal: 10.5 });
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
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].position.description).toHaveLength(510);
    });

    it('writes the tax amount of a line with a rate: net total x rate / 100, at 4 decimals (BR-BPP-SUPPLIER-DOCUMENT-042)', () => {
      const { positions, header } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 10.05, totalTax: 2.11, total: 12.16 },
          lines: [
            { description: 'Odd', quantity: 1, unitPrice: 10.05, amount: 10.05, taxRate: 21 },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].taxes).toEqual([{ percentage: 21, amount: 2.1105 }]);
      expect(header.extractedData.positions[0].taxes).toEqual([{ percentage: 21, amount: 2.1105 }]);
    });

    it('writes a negative tax amount for a negative line (discount or advance)', () => {
      const { positions } = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 80, totalTax: 16.8, total: 96.8 },
          lines: [
            { description: 'Goods', quantity: 1, unitPrice: 100, amount: 100, taxRate: 21 },
            { description: 'Advance', quantity: 1, unitPrice: -20, amount: -20, taxRate: 21 },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[1].taxes).toEqual([{ percentage: 21, amount: -4.2 }]);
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
            },
          ],
        }),
        { legalEntityId: null, totalAmountTolerance: 0.01 },
      );

      expect(positions[0].taxes).toEqual([{ percentage: 0, amount: 0 }]);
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
            },
            {
              description: 'Service',
              quantity: 1,
              unitPrice: 80,
              amount: 80,
              taxRate: null,
            },
          ],
          taxes: [{ kind: 'TAX', rate: 21, taxableAmount: 20, taxAmount: 4.2 }],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01 },
      );

    it('marks the invoice with manual tax amounts: the breakdown stores the amounts read', () => {
      expect(withLinesAndTaxes().header.hasManualTaxAmounts).toBe(true);
    });

    it('stores the mapped header, positions with their taxes and tax breakdown as the snapshot, with no confidence anywhere (BR-BPP-PURCHASE-INVOICE-HEADER-068)', () => {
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
          paidAmount: 0,
          legalEntityId: 'le-1',
        },
        positions: [
          { position: mapped.positions[0].position, taxes: [{ percentage: 21, amount: 4.2 }] },
          { position: mapped.positions[1].position, taxes: [] },
        ],
        taxBreakdowns: [{ percentage: 21, base: 20, amount: 4.2 }],
        extraFields: [],
        doubt: { reasons: [], review: null },
        readings: [
          {
            step: 'STEP_ONE',
            model: 'claude-haiku-5-5-20260101',
            agent: 'invoice-step-one',
            version: '1.0',
            runId: 'run-1',
            replacedFields: [],
          },
        ],
      });
      expect(JSON.stringify(mapped.header.extractedData)).not.toContain('confidence');
    });

    it('stores every OCR extra field as a name and a value', () => {
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          extraFields: [
            { name: 'agencyCode', value: 'MAD01' },
            { name: 'locator', value: 'XK29QZ' },
          ],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01 },
      );

      expect(mapped.header.extractedData.extraFields).toEqual([
        { name: 'agencyCode', value: 'MAD01' },
        { name: 'locator', value: 'XK29QZ' },
      ]);
    });

    it('leaves out the extra fields of an ENCRYPTED definition: the snapshot is plaintext', () => {
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          extraFields: [
            { name: 'agencyCode', value: 'MAD01' },
            { name: 'taxSecret', value: 'S-123' },
          ],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01, encryptedFieldKeys: ['taxSecret'] },
      );

      expect(mapped.header.extractedData.extraFields).toEqual([
        { name: 'agencyCode', value: 'MAD01' },
      ]);
    });

    it('stores an empty extraFields list when the OCR returned none', () => {
      expect(withLinesAndTaxes().header.extractedData.extraFields).toEqual([]);
    });

    it('stores the doubt reasons the extraction found, with no review yet (BR-BPP-PURCHASE-INVOICE-HEADER-069)', () => {
      const reasons = [
        { code: 'MODEL_NEEDS_REVIEW' as const, reviewReason: 'smudged' },
        { code: 'KEY_FIELD_MISSING' as const, field: 'invoiceDate' as const },
      ];
      const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(ocrResult(), {
        legalEntityId: 'le-1',
        totalAmountTolerance: 0.01,
        doubtReasons: reasons,
      });

      expect(mapped.header.extractedData.doubt).toEqual({ reasons, review: null });
    });

    it('records the step 1 reading first: the agent, its version, the run and the model', () => {
      const { readings } = withLinesAndTaxes().header.extractedData;

      expect(readings).toHaveLength(1);
      expect(readings[0]).toMatchObject({
        step: 'STEP_ONE',
        model: 'claude-haiku-5-5-20260101',
        agent: 'invoice-step-one',
        version: '1.0',
        runId: 'run-1',
      });
    });

    it('does not nest the snapshot or the flag inside the snapshot header', () => {
      const { extractedData } = withLinesAndTaxes().header;

      expect(extractedData.header).not.toHaveProperty('extractedData');
      expect(extractedData.header).not.toHaveProperty('hasManualTaxAmounts');
    });
  });

  describe('line amounts printed with the tax included', () => {
    // CORVELA 2026/000001: lines add up to the total (261.00), subtotal 237.27, tax 23.73 (VAT 10 %).
    const corvela = (taxRate: number | null, tolerance = 0.01) =>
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
            },
            {
              description: 'Breakfast',
              quantity: null,
              unitPrice: null,
              amount: 88,
              taxRate,
            },
            {
              description: 'Parking',
              quantity: null,
              unitPrice: null,
              amount: 63,
              taxRate,
            },
          ],
          taxes: [{ kind: 'TAX', rate: 10, taxableAmount: 237.27, taxAmount: 23.73 }],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: tolerance },
      );

    it('stores the net amount in positionTotal and in the snapshot positions, with the line percentage', () => {
      const mapped = corvela(10);
      const totals = (positions: { position: { positionTotal: number } }[]) =>
        positions.map(({ position }) => position.positionTotal);

      expect(totals(mapped.positions)).toEqual([100, 80, 57.2727]);
      expect(totals(mapped.header.extractedData.positions)).toEqual([100, 80, 57.2727]);
    });

    it('converts proportionally when the lines carry no percentage', () => {
      const mapped = corvela(null);

      expect(mapped.positions.map(({ position }) => position.positionTotal)).toEqual([
        99.9989, 79.9991, 57.2721,
      ]);
    });

    it('leaves the header amounts and the tax breakdown as read', () => {
      const mapped = corvela(10);

      expect(mapped.header).toMatchObject({ subtotal: 237.27, taxAmount: 23.73, totalAmount: 261 });
      expect(mapped.taxBreakdowns).toEqual([{ percentage: 10, base: 237.27, amount: 23.73 }]);
    });

    it('reports the conversion with the amounts before and after, per position', () => {
      expect(corvela(10).lineAmountsConversion).toEqual({
        subtotal: 237.27,
        total: 261,
        tolerance: 0.01,
        lines: [
          { positionNumber: 1, before: 110, after: 100 },
          { positionNumber: 2, before: 88, after: 80 },
          { positionNumber: 3, before: 63, after: 57.2727 },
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
            },
            {
              description: 'B',
              quantity: null,
              unitPrice: null,
              amount: null,
              taxRate: null,
            },
            {
              description: 'C',
              quantity: null,
              unitPrice: null,
              amount: 110,
              taxRate: 10,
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

    describe('unit price and subtotal of the lines', () => {
      const mapLines = (
        lines: {
          quantity: number | null;
          unitPrice: number | null;
          amount: number;
          taxRate: number | null;
        }[],
        header: { subtotal: number; total: number },
      ) =>
        businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
          ocrResult({
            header: { ...ocrResult().header, ...header },
            lines: lines.map((line) => ({ description: 'L', ...line })),
          }),
          { legalEntityId: null, totalAmountTolerance: 0.01 },
        );

      it('stores the net amount as subtotal and unitPrice on a converted line of quantity 1', () => {
        const mapped = mapLines(
          [
            { quantity: 1, unitPrice: 87, amount: 87, taxRate: 10 },
            { quantity: 1, unitPrice: 20, amount: 20, taxRate: null },
          ],
          { subtotal: 99.09, total: 107 },
        );

        expect(mapped.positions[0].position).toMatchObject({
          quantity: 1,
          unitPrice: 79.0909,
          subtotal: 79.0909,
          positionTotal: 79.0909,
        });
        expect(mapped.header.extractedData.positions[0].position).toMatchObject({
          unitPrice: 79.0909,
          subtotal: 79.0909,
        });
      });

      it('divides the net amount by the quantity for the unit price', () => {
        const mapped = mapLines([{ quantity: 3, unitPrice: 110, amount: 330, taxRate: 10 }], {
          subtotal: 300,
          total: 330,
        });

        expect(mapped.positions[0].position).toMatchObject({
          quantity: 3,
          unitPrice: 100,
          subtotal: 300,
          positionTotal: 300,
        });
      });

      it('uses quantity 1 when the line has none', () => {
        const mapped = mapLines([{ quantity: null, unitPrice: null, amount: 110, taxRate: 10 }], {
          subtotal: 100,
          total: 110,
        });

        expect(mapped.positions[0].position).toMatchObject({
          quantity: 1,
          unitPrice: 100,
          subtotal: 100,
        });
      });

      it('keeps the net of a converted line at 4 decimals and adds no rounding remainder to it', () => {
        const mapped = mapLines(
          [
            { quantity: 1, unitPrice: 11.1, amount: 11.1, taxRate: 10 },
            { quantity: 1, unitPrice: 50, amount: 50, taxRate: null },
          ],
          { subtotal: 60.1, total: 61.1 },
        );

        expect(mapped.positions[0].position).toMatchObject({
          unitPrice: 10.0909,
          subtotal: 10.0909,
          positionTotal: 10.0909,
        });
      });

      it('keeps an exempt line as printed when the converted lines and it match the subtotal', () => {
        const mapped = mapLines(
          [
            { quantity: 2, unitPrice: 10, amount: 20, taxRate: null },
            { quantity: 1, unitPrice: 110, amount: 110, taxRate: 10 },
          ],
          { subtotal: 120, total: 130 },
        );

        expect(mapped.positions[0].position).toMatchObject({
          quantity: 2,
          unitPrice: 10,
          subtotal: 20,
          positionTotal: 20,
        });
        expect(mapped.positions[1].position).toMatchObject({ unitPrice: 100, subtotal: 100 });
      });

      it('keeps unitPrice and subtotal as read when the lines are net', () => {
        const mapped = mapLines(
          [
            { quantity: 2, unitPrice: 40, amount: 80, taxRate: 21 },
            { quantity: 1, unitPrice: 20, amount: 20, taxRate: 21 },
          ],
          { subtotal: 100, total: 121 },
        );

        expect(mapped.lineAmountsConversion).toBeNull();
        expect(mapped.positions[0].position).toMatchObject({
          unitPrice: 40,
          subtotal: 80,
          positionTotal: 80,
        });
      });

      it('keeps them as read when the lines match neither total', () => {
        const mapped = mapLines([{ quantity: 2, unitPrice: 25, amount: 50, taxRate: 21 }], {
          subtotal: 100,
          total: 121,
        });

        expect(mapped.positions[0].position).toMatchObject({ unitPrice: 25, subtotal: 50 });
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
            },
            {
              description: 'B',
              quantity: null,
              unitPrice: null,
              amount: 80,
              taxRate: null,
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
            },
            {
              description: 'B',
              quantity: null,
              unitPrice: null,
              amount: 30,
              taxRate: null,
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
        },
        {
          description: 'B',
          quantity: null,
          unitPrice: null,
          amount: 110,
          taxRate: 10,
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

  describe('a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)', () => {
    // Tax-inclusive lines: 290 - 29 = 261 (the total). The commission is a line of its own, with
    // its tax, and the header carries no discount.
    const withCommission = () =>
      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 237.27, totalTax: 23.73, total: 261 },
          lines: [
            { description: 'Car rental', quantity: 1, unitPrice: 290, amount: 290, taxRate: 10 },
            {
              description: 'Agency commission',
              quantity: 1,
              unitPrice: -29,
              amount: -29,
              taxRate: 10,
            },
          ],
          taxes: [{ kind: 'TAX', rate: 10, taxableAmount: 237.27, taxAmount: 23.73 }],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 0.01 },
      );

    it('keeps the commission as a negative line, with its description as printed, its net amount and its tax', () => {
      const [, commission] = withCommission().positions;

      expect(commission.position).toMatchObject({
        description: 'Agency commission',
        quantity: 1,
        unitPrice: -26.3636,
        subtotal: -26.3636,
      });
      expect(commission.taxes).toEqual([{ percentage: 10, amount: -2.6364 }]);
    });

    it('passes the tax-inclusive conversion with the negative line: the net amounts add up to the subtotal', () => {
      const mapped = withCommission();
      const totals = mapped.positions.map(({ position }) => position.positionTotal);

      expect(totals).toEqual([263.6364, -26.3636]);
      expect(totals.reduce((sum, total) => sum + total, 0)).toBeCloseTo(237.27, 2);
      expect(mapped.lineAmountsConversion).not.toBeNull();
    });

    it('gives the commission no special treatment: no discount on the header or on the position', () => {
      const mapped = withCommission();

      expect(mapped.header).not.toHaveProperty('discountAmount');
      expect(mapped.positions[1].position).toMatchObject({ discountPercent: 0, discountAmount: 0 });
    });
  });

  describe('deduced tax rate of the breakdown', () => {
    // CORVELA 2026/000001 as Azure read it: the breakdown has only the tax amount.
    const deduction = {
      percentage: 10,
      subtotal: 237.27,
      taxAmount: 23.73,
      total: 261,
      tolerance: 0.01,
    };
    const corvela = (
      lines: BusinessPartnerPortalInvoiceOcrResult['lines'],
      taxRateDeduction: typeof deduction | null = deduction,
    ) =>
      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
        ocrResult({
          header: { ...ocrResult().header, subtotal: 237.27, totalTax: 23.73, total: 261 },
          lines,
          taxes: [{ kind: 'TAX', rate: null, taxableAmount: null, taxAmount: 23.73 }],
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
      },
      {
        description: 'Breakfast',
        quantity: null,
        unitPrice: null,
        amount: 88,
        taxRate: null,
      },
      {
        description: 'Parking',
        quantity: null,
        unitPrice: null,
        amount: 63,
        taxRate: 10,
      },
    ];

    it('completes the breakdown row with the subtotal as base and the deduced percentage', () => {
      const mapped = corvela(inclusiveLines);

      expect(mapped.taxBreakdowns).toEqual([{ percentage: 10, base: 237.27, amount: 23.73 }]);
      expect(mapped.header.extractedData.taxBreakdowns).toEqual(mapped.taxBreakdowns);
    });

    it('gives the lines without percentage a tax when the lines were tax inclusive', () => {
      const mapped = corvela(inclusiveLines);

      expect(mapped.lineAmountsConversion).not.toBeNull();
      expect(mapped.positions.map(({ taxes }) => taxes)).toEqual([
        [{ percentage: 10, amount: 9.9999 }],
        [{ percentage: 10, amount: 7.9999 }],
        [{ percentage: 10, amount: 5.7273 }],
      ]);
      expect(mapped.header.extractedData.positions.map(({ taxes }) => taxes)).toEqual(
        mapped.positions.map(({ taxes }) => taxes),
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
            },
            {
              description: 'B',
              quantity: null,
              unitPrice: null,
              amount: 140,
              taxRate: null,
            },
          ],
          taxes: [{ kind: 'TAX', rate: null, taxableAmount: null, taxAmount: 23.73 }],
        }),
        { legalEntityId: 'le-1', totalAmountTolerance: 5, taxRateDeduction: deduction },
      );

      expect(mapped.lineAmountsConversion).not.toBeNull();
      expect(mapped.positions.map(({ taxes }) => taxes)).toEqual([
        [{ percentage: 21, amount: 21 }],
        [{ percentage: 10, amount: 11.5701 }],
      ]);
    });

    it('leaves the lines without tax when they were read as net', () => {
      const mapped = corvela([
        {
          description: 'Room',
          quantity: null,
          unitPrice: null,
          amount: 237.27,
          taxRate: null,
        },
      ]);

      expect(mapped.lineAmountsConversion).toBeNull();
      expect(mapped.positions[0].taxes).toEqual([]);
      expect(mapped.taxBreakdowns).toEqual([{ percentage: 10, base: 237.27, amount: 23.73 }]);
    });

    it('changes nothing without a deduction', () => {
      const mapped = corvela(inclusiveLines, null);

      expect(mapped.taxBreakdowns).toEqual([{ percentage: null, base: null, amount: 23.73 }]);
      expect(mapped.positions.map(({ taxes }) => taxes)).toEqual([
        [],
        [],
        [{ percentage: 10, amount: 5.7273 }],
      ]);
    });

    it('does not touch the OCR result it maps', () => {
      const result = ocrResult({
        lines: inclusiveLines,
        taxes: [{ kind: 'TAX', rate: null, taxableAmount: null, taxAmount: 23.73 }],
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

  describe('tax breakdown', () => {
    const breakdownsOf = (taxes: BusinessPartnerPortalInvoiceOcrResult['taxes']) =>
      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(ocrResult({ taxes }), {
        legalEntityId: null,
        totalAmountTolerance: 0.01,
      });

    it('maps rate, taxable base and tax amount as printed, with no catalogue match', () => {
      const { taxBreakdowns } = breakdownsOf([
        { kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 },
      ]);

      expect(taxBreakdowns).toEqual([{ percentage: 21, base: 100, amount: 21 }]);
    });

    // Montaró 4000012345: "Non Hotel Sup -626.80" has no rate and no tax amount, and does not add
    // up to the total (BR-BPP-SUPPLIER-DOCUMENT-042).
    it('drops a row read with neither rate nor tax amount, with or without a base, from the rows and the snapshot', () => {
      const mapped = breakdownsOf([
        { kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 },
        { kind: 'TAX', rate: null, taxableAmount: -626.8, taxAmount: null },
        { kind: 'TAX', rate: null, taxableAmount: null, taxAmount: null },
      ]);

      expect(mapped.taxBreakdowns).toEqual([{ percentage: 21, base: 100, amount: 21 }]);
      expect(mapped.header.extractedData.taxBreakdowns).toEqual([
        { percentage: 21, base: 100, amount: 21 },
      ]);
    });

    it('keeps a row with a rate and no tax amount, and a row with a tax amount and no rate', () => {
      const mapped = breakdownsOf([
        { kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: null },
        { kind: 'TAX', rate: null, taxableAmount: null, taxAmount: 5 },
      ]);

      expect(mapped.taxBreakdowns).toEqual([
        { percentage: 21, base: 100, amount: null },
        { percentage: null, base: null, amount: 5 },
      ]);
      expect(mapped.header.extractedData.taxBreakdowns).toEqual(mapped.taxBreakdowns);
    });

    it('does not touch the raw OCR result: the dropped row stays in it', () => {
      const result = ocrResult({
        taxes: [{ kind: 'TAX', rate: null, taxableAmount: -626.8, taxAmount: null }],
      });
      const before = structuredClone(result);

      businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(result, {
        legalEntityId: null,
        totalAmountTolerance: 0.01,
      });

      expect(result).toEqual(before);
    });
  });

  describe('Montaro 2026/000031: line values keep 4 decimals and round once per rate (BR-BPP-SUPPLIER-DOCUMENT-043)', () => {
    // Printed lines with the tax included, already expanded by printedCount (the step 1 answer
    // maps one entry per printed line). They add up to the total 6697.20.
    const printed = (amount: number, taxRate: number) => ({
      description: 'L',
      quantity: 1,
      unitPrice: amount,
      amount,
      taxRate,
    });
    const lines = [
      ...[990, 990, 120, 120, 108, 108, 300, 300, -198].map((amount) => printed(amount, 21)),
      ...[560, 560, 360, 280.8, 1123.2, 1123.2, 280.8, -428.8].map((amount) => printed(amount, 10)),
    ];
    const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
      ocrResult({
        header: { ...ocrResult().header, subtotal: 5853.81, totalTax: 843.39, total: 6697.2 },
        lines,
        taxes: [
          { kind: 'TAX', rate: 10, taxableAmount: 3508.36, taxAmount: 350.84 },
          { kind: 'TAX', rate: 21, taxableAmount: 2345.45, taxAmount: 492.55 },
          { kind: 'TAX', rate: null, taxableAmount: -626.8, taxAmount: null },
        ],
      }),
      { legalEntityId: null, totalAmountTolerance: 0.01 },
    );
    const sumRounded = (values: number[]) =>
      Math.round(values.reduce((acc, value) => acc + value, 0) * 100) / 100;
    const ofRate = (rate: number) =>
      mapped.positions.filter(({ taxes }) => taxes[0]?.percentage === rate);

    it('stores the net of a line at 4 decimals instead of rounding it to cents', () => {
      expect(mapped.positions[0].position).toMatchObject({
        unitPrice: 818.1818,
        subtotal: 818.1818,
        positionTotal: 818.1818,
      });
    });

    it('adds the lines of each rate up to the printed base once rounded to cents', () => {
      expect(sumRounded(ofRate(21).map(({ position }) => position.positionTotal))).toBe(2345.45);
      expect(sumRounded(ofRate(10).map(({ position }) => position.positionTotal))).toBe(3508.36);
    });

    it('adds the line taxes of each rate up to the printed tax once rounded to cents', () => {
      expect(sumRounded(ofRate(21).map(({ taxes }) => taxes[0].amount!))).toBe(492.55);
      expect(sumRounded(ofRate(10).map(({ taxes }) => taxes[0].amount!))).toBe(350.84);
    });

    it('moves no rounding remainder onto the largest line', () => {
      // 990 / 1.21 = 818.1818...: every equal line keeps the same value.
      const nets = ofRate(21).map(({ position }) => position.positionTotal);

      expect(nets.filter((net) => net === 818.1818)).toHaveLength(2);
      expect(nets).toContain(-163.6364);
    });
  });

  describe('Robleda Servizi: the supplier rounds each line net to cents (BR-BPP-SUPPLIER-DOCUMENT-043)', () => {
    const printed = (amount: number, taxRate: number | null) => ({
      description: 'L',
      quantity: 1,
      unitPrice: amount,
      amount,
      taxRate,
    });
    const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(
      ocrResult({
        header: { ...ocrResult().header, subtotal: 6082.32, totalTax: 561.68, total: 6644 },
        lines: [
          ...Array.from({ length: 58 }, () => printed(87, 10)),
          ...Array.from({ length: 42 }, () => printed(27, 10)),
          ...Array.from({ length: 58 }, () => printed(2, null)),
          ...Array.from({ length: 4 }, () => printed(87, null)),
          printed(0, null),
        ],
        taxes: [
          { kind: 'TAX', rate: 10, taxableAmount: 5618.32, taxAmount: 561.68 },
          { kind: 'TAX', rate: null, taxableAmount: 464, taxAmount: 0 },
        ],
      }),
      { legalEntityId: null, totalAmountTolerance: 0.01 },
    );
    const totals = mapped.positions.map(({ position }) => position.positionTotal);

    it('stores each net rounded to cents because the printed base proves that method', () => {
      expect(totals[0]).toBe(79.09);
      expect(totals[58]).toBe(24.55);
      expect(mapped.positions[0].position).toMatchObject({ unitPrice: 79.09, subtotal: 79.09 });
    });

    it('adds the lines up to the printed subtotal exactly', () => {
      expect(Math.round(totals.reduce((sum, total) => sum + total, 0) * 100) / 100).toBe(6082.32);
    });
  });
});
