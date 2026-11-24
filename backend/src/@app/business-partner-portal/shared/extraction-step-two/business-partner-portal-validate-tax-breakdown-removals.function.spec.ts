import { businessPartnerPortalValidateTaxBreakdownRemovals } from './business-partner-portal-validate-tax-breakdown-removals.function.js';

// Invoice ade28b78-d250-4ce9-b85b-0b409aa2eed7: the first reading kept the printed line
// "Non Hotel Sup -626.80 -626.80" as row 3 of the breakdown. It only repeats agency discounts
// already inside the 10 % and 21 % bases. Subtotal 5853.81, tax 843.39, total 6697.20.
const row = (breakdownNumber: number, base: number | null, amount: number | null) => ({
  breakdownNumber,
  base,
  amount,
  isHumanCorrected: false,
});

const breakdowns = [row(1, 3508.36, 350.84), row(2, 2345.45, 492.55), row(3, -626.8, null)];
const removal = { breakdownNumber: 3, evidence: 'Non Hotel Sup -626.80 -626.80' };
const header = { subtotal: 5853.81, total: 6697.2, tolerance: 0.01 };

describe('businessPartnerPortalValidateTaxBreakdownRemovals (BR-BPP-PURCHASE-INVOICE-HEADER-086)', () => {
  it('accepts the ade28b78 case: without row 3 the bases and the amounts match the header', () => {
    expect(
      businessPartnerPortalValidateTaxBreakdownRemovals({
        removals: [removal],
        breakdowns,
        ...header,
      }),
    ).toEqual({ isApplied: true, breakdownNumbers: [3] });
  });

  it('accepts nothing to remove without looking at the totals', () => {
    expect(
      businessPartnerPortalValidateTaxBreakdownRemovals({
        removals: [],
        breakdowns,
        subtotal: 1,
        total: 2,
        tolerance: 0.01,
      }),
    ).toEqual({ isApplied: true, breakdownNumbers: [] });
  });

  it('uses the values after the review corrections it is given', () => {
    // Row 2 was corrected by the review to a base that no longer matches the subtotal.
    const result = businessPartnerPortalValidateTaxBreakdownRemovals({
      removals: [removal],
      breakdowns: [row(1, 3508.36, 350.84), row(2, 2000, 492.55), row(3, -626.8, null)],
      ...header,
    });

    expect(result).toMatchObject({ isApplied: false, cause: 'TOTALS_MISMATCH' });
  });

  it('rejects the whole set when the remaining bases do not add up to the subtotal', () => {
    // Removing real row 2 leaves 3508.36 - 626.80 = 2881.56, not 5853.81.
    const result = businessPartnerPortalValidateTaxBreakdownRemovals({
      removals: [{ breakdownNumber: 2, evidence: 'x' }],
      breakdowns,
      ...header,
    });

    expect(result).toMatchObject({ isApplied: false, cause: 'TOTALS_MISMATCH' });
  });

  it('rejects the whole set when subtotal plus the remaining amounts is not the total', () => {
    const result = businessPartnerPortalValidateTaxBreakdownRemovals({
      removals: [removal],
      breakdowns,
      ...header,
      total: 6700,
    });

    expect(result).toMatchObject({ isApplied: false, cause: 'TOTALS_MISMATCH' });
  });

  it('accepts a difference inside the tolerance and rejects one outside it', () => {
    const near = { removals: [removal], breakdowns, subtotal: 5853.81, total: 6697.21 };

    expect(
      businessPartnerPortalValidateTaxBreakdownRemovals({ ...near, tolerance: 0.01 }),
    ).toMatchObject({ isApplied: true });
    expect(
      businessPartnerPortalValidateTaxBreakdownRemovals({ ...near, tolerance: 0.005 }),
    ).toMatchObject({ isApplied: false, cause: 'TOTALS_MISMATCH' });
  });

  it('rejects a row number the invoice does not have', () => {
    const result = businessPartnerPortalValidateTaxBreakdownRemovals({
      removals: [removal, { breakdownNumber: 9, evidence: 'x' }],
      breakdowns,
      ...header,
    });

    expect(result).toMatchObject({ isApplied: false, cause: 'UNKNOWN_BREAKDOWN' });
  });

  it('rejects the set when a targeted row carries a human correction', () => {
    const result = businessPartnerPortalValidateTaxBreakdownRemovals({
      removals: [removal],
      breakdowns: [
        row(1, 3508.36, 350.84),
        row(2, 2345.45, 492.55),
        {
          ...row(3, -626.8, null),
          isHumanCorrected: true,
        },
      ],
      ...header,
    });

    expect(result).toMatchObject({ isApplied: false, cause: 'HUMAN_CORRECTION' });
  });

  it('counts a repeated row number once', () => {
    expect(
      businessPartnerPortalValidateTaxBreakdownRemovals({
        removals: [removal, removal],
        breakdowns,
        ...header,
      }),
    ).toEqual({ isApplied: true, breakdownNumbers: [3] });
  });

  it('treats a null base or amount of a remaining row as zero', () => {
    expect(
      businessPartnerPortalValidateTaxBreakdownRemovals({
        removals: [removal],
        breakdowns: [...breakdowns, row(4, null, null)],
        ...header,
      }),
    ).toEqual({ isApplied: true, breakdownNumbers: [3] });
  });
});
