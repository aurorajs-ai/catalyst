import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import {
  businessPartnerPortalDeduceBreakdownTaxRate,
  businessPartnerPortalReadDeducibleBreakdown,
  type BusinessPartnerPortalReadDeducibleBreakdownInput,
} from './business-partner-portal-deduce-breakdown-tax-rate.function.js';

const NO_CONFIDENCE = { rate: null, taxableAmount: null, taxAmount: null };

const tax = (
  id: string,
  percentage: number,
  overrides: Partial<BusinessPartnerPortalPurchaseTax> = {},
): BusinessPartnerPortalPurchaseTax => ({
  id,
  code: id,
  percentage,
  category: 'STANDARD_VAT',
  administrativeAreaLevel1Id: null,
  fiscalPositionIds: [],
  ...overrides,
});

const CANARIAS = 'area-canarias';
const catalog = [
  tax('IVA21', 21),
  tax('IVA10', 10),
  tax('IVA4', 4),
  tax('IRPF15', 15, { category: 'WITHHOLDING' }),
  tax('IRPF7', 7, { category: 'WITHHOLDING' }),
  tax('IGIC7', 7, { administrativeAreaLevel1Id: CANARIAS }),
  tax('IGIC3', 3, { administrativeAreaLevel1Id: CANARIAS }),
];

// CORVELA 2026/000001: Azure read only the tax amount; the PDF prints VAT 10 % on 237.27.
const reading = (
  overrides: Partial<BusinessPartnerPortalReadDeducibleBreakdownInput> = {},
): BusinessPartnerPortalReadDeducibleBreakdownInput => ({
  taxes: [{ rate: null, taxableAmount: null, taxAmount: 23.73, confidence: NO_CONFIDENCE }],
  subtotal: 237.27,
  total: 261,
  tolerance: 0.01,
  ...overrides,
});

const deduce = (
  figures: Partial<BusinessPartnerPortalReadDeducibleBreakdownInput> = {},
  context: {
    catalog?: BusinessPartnerPortalPurchaseTax[];
    administrativeAreaLevel1Id?: string | null;
    rowTolerance?: number;
  } = {},
) => {
  const read = businessPartnerPortalReadDeducibleBreakdown(reading(figures));

  return read
    ? businessPartnerPortalDeduceBreakdownTaxRate(read, {
        catalog: context.catalog ?? catalog,
        administrativeAreaLevel1Id: context.administrativeAreaLevel1Id ?? null,
        rowTolerance: context.rowTolerance ?? 0.01,
      })
    : null;
};

const single = (
  taxAmount: number | null,
  rate: number | null = null,
  base: number | null = null,
) => [{ rate, taxableAmount: base, taxAmount, confidence: NO_CONFIDENCE }];

describe('businessPartnerPortalReadDeducibleBreakdown', () => {
  it('returns the figures of a single row with only the tax amount that add up', () => {
    expect(businessPartnerPortalReadDeducibleBreakdown(reading())).toEqual({
      subtotal: 237.27,
      taxAmount: 23.73,
      total: 261,
      tolerance: 0.01,
    });
  });

  it('accepts figures that add up within the tolerance it receives', () => {
    expect(
      businessPartnerPortalReadDeducibleBreakdown(reading({ total: 261.05, tolerance: 0.05 })),
    ).not.toBeNull();
  });

  describe('returns null', () => {
    it('with two breakdown rows', () => {
      const row = {
        rate: null,
        taxableAmount: null,
        taxAmount: 11.865,
        confidence: NO_CONFIDENCE,
      };

      expect(
        businessPartnerPortalReadDeducibleBreakdown(reading({ taxes: [row, row] })),
      ).toBeNull();
    });

    it('without breakdown rows', () => {
      expect(businessPartnerPortalReadDeducibleBreakdown(reading({ taxes: [] }))).toBeNull();
    });

    it('when the row already carries a percentage', () => {
      expect(
        businessPartnerPortalReadDeducibleBreakdown(reading({ taxes: single(23.73, 10) })),
      ).toBeNull();
    });

    it('when the row already carries a base', () => {
      expect(
        businessPartnerPortalReadDeducibleBreakdown(
          reading({ taxes: single(23.73, null, 237.27) }),
        ),
      ).toBeNull();
    });

    it('when the row has no tax amount', () => {
      expect(
        businessPartnerPortalReadDeducibleBreakdown(reading({ taxes: single(null) })),
      ).toBeNull();
    });

    it.each([
      ['subtotal', { subtotal: null }],
      ['total', { total: null }],
    ])('when the %s was not read', (_name, overrides) => {
      expect(businessPartnerPortalReadDeducibleBreakdown(reading(overrides))).toBeNull();
    });

    it('when the subtotal is zero', () => {
      expect(
        businessPartnerPortalReadDeducibleBreakdown(reading({ subtotal: 0, total: 23.73 })),
      ).toBeNull();
    });

    it('when subtotal plus tax amount does not add up to the total', () => {
      expect(businessPartnerPortalReadDeducibleBreakdown(reading({ total: 262 }))).toBeNull();
    });

    it('when the difference is two cents with a one cent tolerance', () => {
      expect(businessPartnerPortalReadDeducibleBreakdown(reading({ total: 261.02 }))).toBeNull();
    });
  });
});

describe('businessPartnerPortalDeduceBreakdownTaxRate', () => {
  it('deduces 10 % for the CORVELA invoice and reports the figures it used', () => {
    expect(deduce()).toEqual({
      percentage: 10,
      subtotal: 237.27,
      taxAmount: 23.73,
      total: 261,
      tolerance: 0.01,
    });
  });

  it.each([
    ['a small ticket whose cuota rounding moves the ratio to 10.01 %', 9.09, 0.91, 10, 10],
    ['a small ticket at 21 %', 12.34, 2.59, 14.93, 21],
  ])(
    'matches by amount, not by rounded percentage: %s',
    (_name, subtotal, taxAmount, total, expected) => {
      expect(deduce({ taxes: single(taxAmount), subtotal, total })?.percentage).toBe(expected);
    },
  );

  it('returns the percentage of the catalog tax, not the ratio cuota / subtotal', () => {
    // 12.5 % of 33.33 is 4.17 (4.16625 rounded): the ratio 4.17 / 33.33 would be 12.51 %.
    const result = deduce(
      { taxes: single(4.17), subtotal: 33.33, total: 37.5 },
      { catalog: [tax('X', 12.5)] },
    );

    expect(result?.percentage).toBe(12.5);
  });

  it('matches the amount within the row tolerance it receives', () => {
    // 10 % of 237.27 is 23.73; a cuota of 23.77 is 4 cents off and the sum holds.
    const result = deduce(
      { taxes: single(23.77), total: 261.04, tolerance: 0.1 },
      { rowTolerance: 0.05 },
    );

    expect(result?.percentage).toBe(10);
  });

  describe('deduces nothing', () => {
    it('when no catalog tax gives that amount (10 % and 21 % in one row: 14.3 %)', () => {
      expect(deduce({ taxes: single(31), subtotal: 200, total: 231 })).toBeNull();
    });

    it('when two catalog taxes give that amount within the tolerance (tiny subtotal)', () => {
      // 0.10 x 10 % = 0.01 and 0.10 x 21 % = 0.02: both within one cent of a 0.01 cuota.
      expect(deduce({ taxes: single(0.01), subtotal: 0.1, total: 0.11 })).toBeNull();
    });

    it('with an empty catalog', () => {
      expect(deduce({}, { catalog: [] })).toBeNull();
    });

    it('when the only match is a withholding: a blended 15 % on a mainland entity', () => {
      // 33 + 220 = 253: the sum holds, 15 % is only IRPF 15, which never adds to the total.
      expect(deduce({ taxes: single(33), subtotal: 220, total: 253 })).toBeNull();
    });

    it('when the match is a regional tax of another region (mainland 3 % is not IGIC 3)', () => {
      expect(deduce({ taxes: single(3), subtotal: 100, total: 103 })).toBeNull();
    });

    it('when the amount is further from the catalog amount than the row tolerance, even if the sum holds', () => {
      // Sum tolerance 0.10 accepts 237.27 + 23.77 = 261.04; the row tolerance 0.02 rejects 4 cents.
      const result = deduce(
        { taxes: single(23.77), total: 261.04, tolerance: 0.1 },
        { rowTolerance: 0.02 },
      );

      expect(result).toBeNull();
    });
  });

  it('prefers the tax of the legal entity region: a Canary entity at 7 % deduces IGIC 7, not IRPF 7', () => {
    const result = deduce(
      { taxes: single(7), subtotal: 100, total: 107 },
      { administrativeAreaLevel1Id: CANARIAS },
    );

    expect(result?.percentage).toBe(7);
  });
});
