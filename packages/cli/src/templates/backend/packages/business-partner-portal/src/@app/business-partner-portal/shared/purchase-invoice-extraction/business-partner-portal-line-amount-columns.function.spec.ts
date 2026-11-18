import { businessPartnerPortalLineAmountColumns } from './business-partner-portal-line-amount-columns.function.js';

describe('businessPartnerPortalLineAmountColumns', () => {
  it('stores the net amount in all three columns of a converted line', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: 2, unitPrice: 55, amount: 110 },
        amount: 100,
        isConverted: true,
      }),
    ).toEqual({ quantity: 2, unitPrice: 50, subtotal: 100, positionTotal: 100 });
  });

  it('keeps the printed unit price and quantity x unit price on a line left as read', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: 3, unitPrice: 29, amount: 87 },
        amount: 87,
        isConverted: false,
      }),
    ).toEqual({ quantity: 3, unitPrice: 29, subtotal: 87, positionTotal: 87 });
  });

  it('falls back to the printed amount when the line has no quantity or unit price', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: null, unitPrice: null, amount: 87 },
        amount: 87,
        isConverted: false,
      }),
    ).toEqual({ quantity: 1, unitPrice: 0, subtotal: 87, positionTotal: 87 });
  });

  it('stores 0 for a line without amount', () => {
    expect(
      businessPartnerPortalLineAmountColumns({
        line: { quantity: null, unitPrice: null, amount: null },
        amount: null,
        isConverted: false,
      }),
    ).toEqual({ quantity: 1, unitPrice: 0, subtotal: 0, positionTotal: 0 });
  });
});
