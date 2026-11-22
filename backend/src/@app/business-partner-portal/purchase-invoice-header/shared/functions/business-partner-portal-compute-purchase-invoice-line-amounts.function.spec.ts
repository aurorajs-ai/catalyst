import { BadRequestException } from '@nestjs/common';
import {
  businessPartnerPortalComputePurchaseInvoiceLineAmounts,
  type BusinessPartnerPortalPurchaseInvoiceLineAmounts,
} from './business-partner-portal-compute-purchase-invoice-line-amounts.function.js';

// A line converted from a tax-included price (BR-BPP-SUPPLIER-DOCUMENT-039): 3 x 8.26 is 24.78, but
// the stored subtotal and total are 24.79, so a recompute would change a figure nobody touched.
const CONVERTED: BusinessPartnerPortalPurchaseInvoiceLineAmounts = {
  quantity: 3,
  unitPrice: 8.26,
  subtotal: 24.79,
  discountPercent: 0,
  discountAmount: 0,
  positionTotal: 24.79,
};

describe('businessPartnerPortalComputePurchaseInvoiceLineAmounts', () => {
  describe('a new or changed line is computed', () => {
    it('derives the discount amount from a percent', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 2, unitPrice: 50, discountPercent: 10 },
        }),
      ).toEqual({
        quantity: 2,
        unitPrice: 50,
        subtotal: 100,
        discountPercent: 10,
        discountAmount: 10,
        positionTotal: 90,
      });
    });

    it('derives the discount percent from an amount', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 2, unitPrice: 50, discountAmount: 12.5 },
        }),
      ).toEqual({
        quantity: 2,
        unitPrice: 50,
        subtotal: 100,
        discountPercent: 12.5,
        discountAmount: 12.5,
        positionTotal: 87.5,
      });
    });

    it('keeps a zero percent as no discount', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1, unitPrice: 19.99, discountPercent: 0 },
        }),
      ).toMatchObject({ subtotal: 19.99, discountAmount: 0, positionTotal: 19.99 });
    });

    it('answers a zero percent when the subtotal is zero, instead of dividing by it', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 0, unitPrice: 10, discountAmount: 5 },
        }),
      ).toMatchObject({ subtotal: 0, discountPercent: 0, discountAmount: 5, positionTotal: -5 });
    });

    it('rounds every figure half away from zero to cents', () => {
      // subtotal: 1.005 x 1 is a printed half
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1.005, unitPrice: 1, discountPercent: 0 },
        }),
      ).toMatchObject({ quantity: 1.005, subtotal: 1.01 });
      // percent path: 33.33 % of 10.01 = 3.336333 -> 3.34
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1, unitPrice: 10.01, discountPercent: 33.33 },
        }),
      ).toMatchObject({ discountAmount: 3.34, positionTotal: 6.67 });
      // amount path: 1 / 3 of the subtotal -> 33.33 %
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1, unitPrice: 3, discountAmount: 1 },
        }),
      ).toMatchObject({ discountPercent: 33.33, positionTotal: 2 });
    });

    it('rounds half away from zero on a negative line', () => {
      // 10 % of -10.05 is -1.005, which rounds away from zero to -1.01
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1, unitPrice: -10.05, discountPercent: 10 },
        }),
      ).toMatchObject({ subtotal: -10.05, discountAmount: -1.01, positionTotal: -9.04 });
    });

    it('computes a credit line with a negative unit price and an amount discount', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 2, unitPrice: -50, discountAmount: -10 },
        }),
      ).toMatchObject({
        subtotal: -100,
        discountPercent: 10,
        discountAmount: -10,
        positionTotal: -90,
      });
    });

    it('rounds the sent quantity to 4 decimals, the unit price and the percent to 2', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1.00005, unitPrice: 2.005, discountPercent: 12.345 },
        }),
      ).toMatchObject({ quantity: 1.0001, unitPrice: 2.01, discountPercent: 12.35 });
    });

    it('computes a line with no stored row', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1, unitPrice: 0, discountPercent: 0 },
          stored: null,
        }),
      ).toEqual({
        quantity: 1,
        unitPrice: 0,
        subtotal: 0,
        discountPercent: 0,
        discountAmount: 0,
        positionTotal: 0,
      });
    });
  });

  describe('an unchanged stored line keeps its stored amounts', () => {
    it('keeps a converted line that does not satisfy subtotal = quantity x unit price', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 3, unitPrice: 8.26, discountPercent: 0 },
          stored: CONVERTED,
        }),
      ).toEqual(CONVERTED);
    });

    it('returns only the six amounts when the stored row carries more columns', () => {
      const result = businessPartnerPortalComputePurchaseInvoiceLineAmounts({
        sent: { quantity: 3, unitPrice: 8.26, discountPercent: 0 },
        stored: { ...CONVERTED, id: 'pos-1', description: 'Servicio' } as never,
      });

      expect(result).toEqual(CONVERTED);
    });

    it('compares the sent discount amount with the stored amount when an amount is sent', () => {
      const stored = { ...CONVERTED, discountAmount: 2, positionTotal: 22.79 };

      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 3, unitPrice: 8.26, discountAmount: 2 },
          stored,
        }),
      ).toEqual(stored);
    });

    it('treats float noise below the column scale as unchanged', () => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 3.00001, unitPrice: 8.260001, discountPercent: 0.001 },
          stored: CONVERTED,
        }),
      ).toEqual(CONVERTED);
    });
  });

  describe('a changed stored line is recomputed', () => {
    it.each([
      ['quantity', { quantity: 4, unitPrice: 8.26, discountPercent: 0 }, 33.04],
      ['unit price', { quantity: 3, unitPrice: 8.27, discountPercent: 0 }, 24.81],
      ['discount percent', { quantity: 3, unitPrice: 8.26, discountPercent: 10 }, 22.3],
      ['discount amount', { quantity: 3, unitPrice: 8.26, discountAmount: 1 }, 23.78],
    ])('recomputes when the %s changes', (_field, sent, positionTotal) => {
      expect(
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({ sent, stored: CONVERTED })
          .positionTotal,
      ).toBe(positionTotal);
    });
  });

  describe('exactly one discount field must be sent (BR-BPP-PURCHASE-INVOICE-HEADER-084)', () => {
    it.each([
      ['both', { discountPercent: 10, discountAmount: 5 }],
      ['neither', {}],
      ['both null', { discountPercent: null, discountAmount: null }],
    ])('rejects a line that sends %s', (_case, discount) => {
      let error: unknown;

      try {
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1, unitPrice: 1, ...discount },
        });
      } catch (caught) {
        error = caught;
      }

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        translation: 'business-partner-portal.error.purchaseInvoiceLineDiscountExactlyOne',
      });
    });

    it('accepts a zero in either field as a sent field', () => {
      expect(() =>
        businessPartnerPortalComputePurchaseInvoiceLineAmounts({
          sent: { quantity: 1, unitPrice: 1, discountAmount: 0, discountPercent: null },
        }),
      ).not.toThrow();
    });
  });
});
