import {
  businessPartnerPortalGroupedLinesSubtotal,
  type BusinessPartnerPortalSubtotalLine,
} from './business-partner-portal-grouped-lines-subtotal.function.js';

const vat = (taxId: string, category = 'STANDARD_VAT') => ({ taxId, percentage: null, category });
const line = (
  positionTotal: number,
  ...taxes: BusinessPartnerPortalSubtotalLine['taxes']
): BusinessPartnerPortalSubtotalLine => ({ positionTotal, taxes });
const net = (printed: number, rate: number) => Math.round((printed / (1 + rate / 100)) * 1e4) / 1e4;

describe('businessPartnerPortalGroupedLinesSubtotal (BR-BPP-PURCHASE-INVOICE-HEADER-085)', () => {
  it('adds the groups of each tax rounded once to cents: Barcelo prints 5853.81, not 5853.82', () => {
    const lines = [
      ...[990, 990, 120, 120, 108, 108, 300, 300, -198].map((printed) =>
        line(net(printed, 21), vat('vat-21')),
      ),
      ...[560, 560, 360, 280.8, 1123.2, 1123.2, 280.8, -428.8].map((printed) =>
        line(net(printed, 10), vat('vat-10')),
      ),
    ];

    // 2345.4545 -> 2345.45 and 3508.3636 -> 3508.36; one rounding of every line gives 5853.82.
    expect(businessPartnerPortalGroupedLinesSubtotal(lines)).toBe(5853.81);
  });

  it('counts a line with VAT and a withholding once, under its VAT', () => {
    const lines = [
      line(100.004, vat('vat-21'), vat('irpf-15', 'WITHHOLDING')),
      line(100.004, vat('vat-21')),
    ];

    // One group of 200.008 gives 200.01; keying by the withholding too would give 200.00.
    expect(businessPartnerPortalGroupedLinesSubtotal(lines)).toBe(200.01);
  });

  it('treats a rental withholding like a withholding', () => {
    const lines = [
      line(100.004, vat('vat-21'), vat('rent-19', 'RENTAL_WITHHOLDING')),
      line(100.004, vat('vat-21')),
    ];

    expect(businessPartnerPortalGroupedLinesSubtotal(lines)).toBe(200.01);
  });

  it('keeps the lines without any ordinary tax in one group of their own', () => {
    const lines = [
      line(0.004),
      line(0.004, vat('irpf-15', 'WITHHOLDING')),
      line(0.004, vat('vat-21')),
    ];

    // The no-tax group is 0.008 -> 0.01, and the VAT group 0.004 -> 0.00.
    expect(businessPartnerPortalGroupedLinesSubtotal(lines)).toBe(0.01);
  });

  it('keys a line with two ordinary taxes by both, apart from the lines with only one', () => {
    const lines = [
      line(0.004, vat('vat-21'), vat('surcharge-5.2')),
      line(0.004, vat('surcharge-5.2'), vat('vat-21')),
      line(0.004, vat('vat-21')),
    ];

    // Group vat-21 + surcharge: 0.008 -> 0.01; group vat-21: 0.004 -> 0.00.
    expect(businessPartnerPortalGroupedLinesSubtotal(lines)).toBe(0.01);
  });

  it('keys a tax without catalog entry by its percentage', () => {
    const unmatched = (percentage: number) => ({ taxId: null, percentage, category: null });
    const lines = [
      line(0.004, unmatched(7)),
      line(0.004, unmatched(7)),
      line(0.004, unmatched(8)),
      line(0.004, unmatched(9)),
    ];

    // 7 %: 0.008 -> 0.01; 8 % and 9 %: 0.004 -> 0.00 each. One group of all would be 0.02 and one
    // group per line 0.00.
    expect(businessPartnerPortalGroupedLinesSubtotal(lines)).toBe(0.01);
  });

  it('leaves a line that carries a pass-through tax out of the subtotal', () => {
    const lines = [line(100, vat('vat-21')), line(50, vat('suplido', 'PASS_THROUGH'))];

    expect(businessPartnerPortalGroupedLinesSubtotal(lines)).toBe(100);
  });

  it('is 0 without lines', () => {
    expect(businessPartnerPortalGroupedLinesSubtotal([])).toBe(0);
  });
});
