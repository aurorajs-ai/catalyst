import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { BadRequestException } from '@nestjs/common';
import {
  businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput,
  type BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource,
} from './business-partner-portal-build-purchase-invoice-review-derive-input.function.js';

const CATALOG: BusinessPartnerPortalPurchaseTax[] = [
  {
    id: 'vat-21',
    code: 'VAT21',
    percentage: 21,
    category: 'STANDARD_VAT',
    administrativeAreaLevel1Id: null,
    fiscalPositionIds: [],
  },
];

const context = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource['context']> = {},
): BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource['context'] => ({
  invoice: { fiscalPositionId: 'fp-stored' },
  readTotalAmount: 121,
  supplier: { administrativeAreaLevel1Id: 'region-1' },
  legalEntity: {
    sendWithUnmatchedTaxes: true,
    sendWithAmbiguousTaxes: true,
    rowAmountTolerance: 0.02,
    totalAmountTolerance: 0.1,
  },
  catalog: CATALOG,
  stored: {
    positions: [
      {
        id: 'pos-1',
        positionNumber: 1,
        description: 'Servicio',
        quantity: 1,
        unitPrice: 100,
        subtotal: 100,
        discountPercent: 0,
        discountAmount: 0,
        positionTotal: 100,
      },
    ],
    positionTaxes: [
      {
        id: 'ptx-1',
        purchaseInvoicePositionId: 'pos-1',
        taxId: null,
        label: 'Tasa local',
        percentage: 7,
        amount: 7,
      },
    ],
    breakdowns: [
      { id: 'brk-1', taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21.5 },
    ],
  },
  readBreakdowns: [
    { taxId: null, label: 'IVA', percentage: 21, base: 100, amount: 21 },
    { taxId: null, label: null, percentage: null, base: null, amount: 23.73 },
  ],
  supplierTin: { read: 'B-READ', master: 'B-MASTER' },
  customerTin: { hasLegalEntity: true, read: null, master: null },
  doubt: { reasons: [{ code: 'KEY_FIELD_MISSING', field: 'invoiceDate' }], review: null },
  ...overrides,
});

const payload = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource['payload']> = {},
): BusinessPartnerPortalPurchaseInvoiceReviewDeriveSource['payload'] => ({
  hasManualTaxAmounts: true,
  fiscalPositionId: 'fp-payload',
  positions: [
    {
      id: 'pos-1',
      quantity: 1,
      unitPrice: 100,
      discountPercent: 0,
      taxes: [{ id: 'ptx-1', taxId: 'vat-21' }, { id: 'ptx-2' }],
    },
  ],
  taxBreakdownAmounts: [{ key: 'vat-21', amount: 21.5 }],
  ...overrides,
});

describe('businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput', () => {
  it('builds the derivation input from the payload (what was edited) and the context (what was read)', () => {
    const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: payload(),
      context: context(),
    });

    expect(input).toEqual({
      header: { hasManualTaxAmounts: true, fiscalPositionId: 'fp-payload', readTotalAmount: 121 },
      // A tax without taxId (an unmatched read the reviewer kept) reaches the derivation as null.
      positions: [
        {
          id: 'pos-1',
          quantity: 1,
          unitPrice: 100,
          subtotal: 100,
          discountPercent: 0,
          discountAmount: 0,
          positionTotal: 100,
          taxes: [
            { id: 'ptx-1', taxId: 'vat-21' },
            { id: 'ptx-2', taxId: null },
          ],
        },
      ],
      manualAmounts: [{ key: 'vat-21', amount: 21.5 }],
      stored: {
        positionTaxes: [{ id: 'ptx-1', taxId: null, percentage: 7, label: 'Tasa local' }],
        breakdowns: [{ taxId: 'vat-21', percentage: 21, label: null, amount: 21.5 }],
      },
      supplier: { administrativeAreaLevel1Id: 'region-1' },
      legalEntity: {
        sendWithUnmatchedTaxes: true,
        sendWithAmbiguousTaxes: true,
        rowAmountTolerance: 0.02,
        totalAmountTolerance: 0.1,
      },
      readBreakdowns: [
        { taxId: null, label: 'IVA', percentage: 21, base: 100, amount: 21 },
        { taxId: null, label: null, percentage: null, base: null, amount: 23.73 },
      ],
      catalog: CATALOG,
      supplierTin: { read: 'B-READ', master: 'B-MASTER' },
      customerTin: { hasLegalEntity: true, read: null, master: null },
      doubt: { reasons: [{ code: 'KEY_FIELD_MISSING', field: 'invoiceDate' }], review: null },
    });
  });

  it('hands over a null supplier as it is: the tax control does not run without one', () => {
    const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: payload(),
      context: context({ supplier: null }),
    });

    expect(input.supplier).toBeNull();
  });

  it('hands over the total the document read, never one from the payload', () => {
    const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: { ...payload(), totalAmount: 999 } as never,
      context: context({ readTotalAmount: 130 }),
    });

    expect(input.header.readTotalAmount).toBe(130);
  });

  it('an omitted fiscalPositionId keeps the stored one, and an explicit null clears it', () => {
    const omitted = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: payload({ fiscalPositionId: undefined }),
      context: context(),
    });
    const cleared = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
      payload: payload({ fiscalPositionId: null }),
      context: context(),
    });

    expect(omitted.header.fiscalPositionId).toBe('fp-stored');
    expect(cleared.header.fiscalPositionId).toBeNull();
  });

  describe('line amounts (BR-BPP-PURCHASE-INVOICE-HEADER-084)', () => {
    const lineOf = (line: Record<string, unknown>) =>
      payload({
        positions: [{ id: 'pos-1', quantity: 1, unitPrice: 100, taxes: [], ...line } as never],
      });

    it('computes the amounts of a line the client edited, from the quantity, price and discount', () => {
      const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
        payload: lineOf({ quantity: 2, unitPrice: 50, discountPercent: 10 }),
        context: context(),
      });

      expect(input.positions[0]).toMatchObject({
        quantity: 2,
        unitPrice: 50,
        subtotal: 100,
        discountPercent: 10,
        discountAmount: 10,
        positionTotal: 90,
      });
    });

    it('keeps the stored amounts of a line whose quantity, price and discount did not change', () => {
      const stored = {
        id: 'pos-1',
        positionNumber: 1,
        description: 'Servicio',
        quantity: 3,
        unitPrice: 8.26,
        subtotal: 24.79,
        discountPercent: 0,
        discountAmount: 0,
        positionTotal: 24.79,
      };
      const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
        payload: lineOf({ quantity: 3, unitPrice: 8.26, discountPercent: 0 }),
        context: context({ stored: { ...context().stored, positions: [stored] } }),
      });

      expect(input.positions[0]).toMatchObject({ subtotal: 24.79, positionTotal: 24.79 });
    });

    it('computes a line that has no stored row', () => {
      const input = businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
        payload: lineOf({ id: 'pos-new', quantity: 3, unitPrice: 8.26, discountPercent: 0 }),
        context: context(),
      });

      expect(input.positions[0]).toMatchObject({ subtotal: 24.78, positionTotal: 24.78 });
    });

    it.each([
      ['both discount fields', { discountPercent: 10, discountAmount: 5 }],
      ['no discount field', {}],
    ])('rejects a line that sends %s', (_case, discount) => {
      expect(() =>
        businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({
          payload: lineOf(discount),
          context: context(),
        }),
      ).toThrow(BadRequestException);
    });
  });
});
