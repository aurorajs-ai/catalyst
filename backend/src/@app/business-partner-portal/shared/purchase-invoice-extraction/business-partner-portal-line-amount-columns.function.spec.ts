import { businessPartnerPortalLineAmountColumns } from './business-partner-portal-line-amount-columns.function.js';

describe('businessPartnerPortalLineAmountColumns', () => {
  it('stores the net amount in all three columns of a converted line', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: 2, unitPrice: 55, amount: 110 },
        amount: 100,
        isConverted: true,
      }),
    ).toEqual({
      quantity: 2,
      unitPrice: 50,
      subtotal: 100,
      discountAmount: 0,
      discountPercent: 0,
      positionTotal: 100,
    });
  });

  it('keeps the printed unit price and quantity x unit price on a line left as read', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: 3, unitPrice: 29, amount: 87 },
        amount: 87,
        isConverted: false,
      }),
    ).toEqual({
      quantity: 3,
      unitPrice: 29,
      subtotal: 87,
      discountAmount: 0,
      discountPercent: 0,
      positionTotal: 87,
    });
  });

  it('falls back to the printed amount and derives the unit price from it when the line has no quantity or unit price (BR-BPP-SUPPLIER-DOCUMENT-041)', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: null, unitPrice: null, amount: 87 },
        amount: 87,
        isConverted: false,
      }),
    ).toEqual({
      quantity: 1,
      unitPrice: 87,
      subtotal: 87,
      discountAmount: 0,
      discountPercent: 0,
      positionTotal: 87,
    });
  });

  it('divides the printed amount by the printed quantity when only the unit price is missing, rounded to cents (BR-BPP-SUPPLIER-DOCUMENT-041)', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: 3, unitPrice: null, amount: 10 },
        amount: 10,
        isConverted: false,
      }),
    ).toEqual({
      quantity: 3,
      unitPrice: 3.33,
      subtotal: 10,
      discountAmount: 0,
      discountPercent: 0,
      positionTotal: 10,
    });
  });

  it('keeps a printed unit price of 0 as read (BR-BPP-SUPPLIER-DOCUMENT-041)', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: null, unitPrice: 0, amount: 10 },
        amount: 10,
        isConverted: false,
      }),
    ).toMatchObject({ quantity: 1, unitPrice: 0, subtotal: 10, positionTotal: 10 });
  });

  it('stores 0 for a line without amount', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: null, unitPrice: null, amount: null },
        amount: null,
        isConverted: false,
      }),
    ).toEqual({
      quantity: 1,
      unitPrice: 0,
      subtotal: 0,
      discountAmount: 0,
      discountPercent: 0,
      positionTotal: 0,
    });
  });

  describe('a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)', () => {
    it('rounds the discount amount and percentage the model computed to the scale of their columns', () => {
      const columns = businessPartnerPortalLineAmountColumns({
        line: {
          quantity: 1,
          unitPrice: 82.24,
          amount: 67.24,
          discountAmount: 15.000000000000004,
          discountPercent: 33.33333333333333,
        },
        amount: 67.24,
        isConverted: false,
      });

      expect(columns.discountAmount).toBe(15);
      expect(columns.discountPercent).toBe(33.33);
    });

    it('rounds the printed percentage of a converted line to the scale of its column', () => {
      const columns = businessPartnerPortalLineAmountColumns({
        line: {
          quantity: 2,
          unitPrice: 55,
          amount: 88,
          discountAmount: 22,
          discountPercent: 16.666666666666668,
        },
        amount: 80,
        isConverted: true,
      });

      expect(columns.discountPercent).toBe(16.67);
    });

    it('keeps the gross price and the printed commission on a line left as read', () => {
      expect(
        businessPartnerPortalLineAmountColumns({
          line: {
            quantity: 1,
            unitPrice: 82.24,
            discountAmount: 15,
            discountPercent: 0,
            amount: 67.24,
          },
          amount: 67.24,
          isConverted: false,
        }),
      ).toEqual({
        quantity: 1,
        unitPrice: 82.24,
        subtotal: 82.24,
        discountAmount: 15,
        discountPercent: 0,
        positionTotal: 67.24,
      });
    });

    it('keeps the printed percentage beside the discount amount', () => {
      expect(
        businessPartnerPortalLineAmountColumns({
          line: { quantity: 2, unitPrice: 50, discountAmount: 10, discountPercent: 10, amount: 90 },
          amount: 90,
          isConverted: false,
        }),
      ).toMatchObject({
        subtotal: 100,
        discountAmount: 10,
        discountPercent: 10,
        positionTotal: 90,
      });
    });

    it('adds the discount back to the printed amount when the line has no quantity or unit price', () => {
      expect(
        businessPartnerPortalLineAmountColumns({
          line: {
            quantity: null,
            unitPrice: null,
            discountAmount: 15,
            discountPercent: 0,
            amount: 67.24,
          },
          amount: 67.24,
          isConverted: false,
        }),
      ).toMatchObject({
        unitPrice: 82.24,
        subtotal: 82.24,
        discountAmount: 15,
        positionTotal: 67.24,
      });
    });

    it('scales the gross of a converted line with the same factor as its net (option A)', () => {
      // Printed with 10% tax: gross 110, discount 22 -> printed amount 88; converted net 80.
      const columns = businessPartnerPortalLineAmountColumns({
        line: { quantity: 2, unitPrice: 55, discountAmount: 22, discountPercent: 0, amount: 88 },
        amount: 80,
        isConverted: true,
      });

      expect(columns).toEqual({
        quantity: 2,
        unitPrice: 50,
        subtotal: 100,
        discountAmount: 20,
        discountPercent: 0,
        positionTotal: 80,
      });
      expect(columns.subtotal - columns.discountAmount).toBe(columns.positionTotal);
    });

    it('stores the net everywhere and no discount when a converted line prints a 0 amount', () => {
      expect(
        businessPartnerPortalLineAmountColumns({
          line: { quantity: 1, unitPrice: 10, discountAmount: 10, discountPercent: 0, amount: 0 },
          amount: 0,
          isConverted: true,
        }),
      ).toMatchObject({ unitPrice: 0, subtotal: 0, discountAmount: 0, positionTotal: 0 });
    });

    it('reads a line without discount fields (stored step-one-v11 answer) as having none', () => {
      expect(
        businessPartnerPortalLineAmountColumns({
          line: { quantity: 3, unitPrice: 29, amount: 87 },
          amount: 87,
          isConverted: false,
        }),
      ).toMatchObject({ subtotal: 87, discountAmount: 0, discountPercent: 0 });
    });
  });
});
