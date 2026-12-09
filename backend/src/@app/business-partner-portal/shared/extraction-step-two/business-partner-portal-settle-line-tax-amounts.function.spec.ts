import { describe, expect, it } from 'vitest';
import { businessPartnerPortalSettleLineTaxAmounts } from './business-partner-portal-settle-line-tax-amounts.function.js';
import type { BusinessPartnerPortalLineTaxPositionChange } from './business-partner-portal-validate-line-tax-corrections.function.js';

const COLUMNS = {
  unitPrice: 50,
  subtotal: 50,
  discountAmount: 0,
  discountPercent: 0,
  positionTotal: 50,
};

const applied = (positions: BusinessPartnerPortalLineTaxPositionChange[]) =>
  ({ isApplied: true, positions }) as const;

describe('businessPartnerPortalSettleLineTaxAmounts (BR-BPP-SUPPLIER-DOCUMENT-042)', () => {
  it('does nothing when no field read replaced a position total', () => {
    const lineTax = applied([{ positionNumber: 1, tax: null, columns: COLUMNS, taxAmount: 5 }]);

    const result = businessPartnerPortalSettleLineTaxAmounts({
      lineTax,
      positionWrites: [{ positionNumber: 1, fixed: { quantity: 2 } }],
      positions: [{ positionNumber: 1, taxRate: 10 }],
    });

    expect(result).toEqual({ lineTax, amountOnly: [] });
  });

  it('emits an amount-only change for a replaced total without a line tax change, with the stored rate', () => {
    const result = businessPartnerPortalSettleLineTaxAmounts({
      lineTax: null,
      positionWrites: [{ positionNumber: 1, fixed: { positionTotal: 27.27 } }],
      positions: [{ positionNumber: 1, taxRate: 10 }],
    });

    expect(result.amountOnly).toEqual([{ positionNumber: 1, taxAmount: 2.727 }]);
  });

  it('emits no change for a replaced total of a position without a tax', () => {
    const result = businessPartnerPortalSettleLineTaxAmounts({
      lineTax: null,
      positionWrites: [{ positionNumber: 1, fixed: { positionTotal: 27.27 } }],
      positions: [{ positionNumber: 1, taxRate: null }],
    });

    expect(result.amountOnly).toEqual([]);
  });

  it('still settles the amount when the line tax corrections were rejected', () => {
    const result = businessPartnerPortalSettleLineTaxAmounts({
      lineTax: { isApplied: false, cause: 'ROW_BASE_MISMATCH', detail: null } as never,
      positionWrites: [{ positionNumber: 1, fixed: { positionTotal: 100 } }],
      positions: [{ positionNumber: 1, taxRate: 21 }],
    });

    expect(result.amountOnly).toEqual([{ positionNumber: 1, taxAmount: 21 }]);
  });

  it('computes the amount of a tax-only correction from the replaced total, not the stored one', () => {
    const result = businessPartnerPortalSettleLineTaxAmounts({
      lineTax: applied([
        { positionNumber: 1, tax: { from: 10, to: 22 }, columns: null, taxAmount: 22 },
      ]),
      positionWrites: [{ positionNumber: 1, fixed: { positionTotal: 200 } }],
      positions: [{ positionNumber: 1, taxRate: 10 }],
    });

    expect(result.lineTax).toEqual(
      applied([{ positionNumber: 1, tax: { from: 10, to: 22 }, columns: null, taxAmount: 44 }]),
    );
    expect(result.amountOnly).toEqual([]);
  });

  it('keeps the amount of a correction that carries its own total columns: they win over the field read', () => {
    const lineTax = applied([
      { positionNumber: 1, tax: { from: 10, to: 22 }, columns: COLUMNS, taxAmount: 11 },
    ]);

    const result = businessPartnerPortalSettleLineTaxAmounts({
      lineTax,
      positionWrites: [{ positionNumber: 1, fixed: { positionTotal: 200 } }],
      positions: [{ positionNumber: 1, taxRate: 10 }],
    });

    expect(result).toEqual({ lineTax, amountOnly: [] });
  });

  it('adds an amount-only change for the positions the corrections did not touch', () => {
    const result = businessPartnerPortalSettleLineTaxAmounts({
      lineTax: applied([
        { positionNumber: 1, tax: { from: 10, to: 22 }, columns: null, taxAmount: 22 },
      ]),
      positionWrites: [{ positionNumber: 2, fixed: { positionTotal: 30 } }],
      positions: [
        { positionNumber: 1, taxRate: 10 },
        { positionNumber: 2, taxRate: 10 },
      ],
    });

    expect(result.amountOnly).toEqual([{ positionNumber: 2, taxAmount: 3 }]);
  });
});
