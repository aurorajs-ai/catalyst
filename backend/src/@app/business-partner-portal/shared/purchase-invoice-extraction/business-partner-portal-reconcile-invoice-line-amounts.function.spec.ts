import { businessPartnerPortalReconcileInvoiceLineAmounts } from './business-partner-portal-reconcile-invoice-line-amounts.function.js';

const line = (amount: number | null, taxRate: number | null = null) => ({ amount, taxRate });

describe('businessPartnerPortalReconcileInvoiceLineAmounts', () => {
  describe('the lines add up to the subtotal', () => {
    it('keeps the amounts as read', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(20, 21), line(80)],
        subtotal: 100,
        total: 121,
        tolerance: 0.01,
      });

      expect(result).toEqual({ reading: 'AS_READ', amounts: [20, 80] });
    });

    it('keeps them as read within the tolerance of the legal entity', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(20), line(79.95)],
        subtotal: 100,
        total: 121,
        tolerance: 0.05,
      });

      expect(result.reading).toBe('AS_READ');
    });

    it('prefers the subtotal when it also equals the total (no tax)', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(40), line(60)],
        subtotal: 100,
        total: 100,
        tolerance: 0.01,
      });

      expect(result.reading).toBe('AS_READ');
    });
  });

  describe('the lines add up to the total and not to the subtotal', () => {
    // CORVELA 2026/000001: lines 261.00, subtotal 237.27, tax 23.73 (VAT 10 %).
    const corvela = (taxRate: number | null) => ({
      lines: [line(110, taxRate), line(88, taxRate), line(63, taxRate)],
      subtotal: 237.27,
      total: 261,
      tolerance: 0.01,
    });

    it('converts each amount with the percentage of its line', () => {
      expect(businessPartnerPortalReconcileInvoiceLineAmounts(corvela(10))).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, 80, 57.27],
      });
    });

    it('converts proportionally by subtotal / total when the lines carry no percentage', () => {
      expect(businessPartnerPortalReconcileInvoiceLineAmounts(corvela(null))).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, 80, 57.27],
      });
    });

    it('puts the rounding remainder on the largest line so the sum is exactly the subtotal', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(10), line(20), line(30.01)],
        subtotal: 50,
        total: 60.01,
        tolerance: 0.01,
      });

      // Proportional: 8.33 + 16.66 + 25.00 = 49.99; the missing cent goes to the 30.01 line.
      expect(result).toEqual({ reading: 'TAX_INCLUSIVE', amounts: [8.33, 16.66, 25.01] });
    });

    it('takes a negative remainder from the largest line', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(100), line(50), line(50.5)],
        subtotal: 180,
        total: 200.5,
        tolerance: 0.01,
      });

      // Proportional: 89.78 + 44.89 + 45.34 = 180.01; the extra cent leaves the 100.00 line.
      expect(result).toEqual({ reading: 'TAX_INCLUSIVE', amounts: [89.77, 44.89, 45.34] });
    });

    it('mixes both methods: lines with a percentage use it, the others the proportion', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(110)],
        subtotal: 200,
        total: 220,
        tolerance: 0.01,
      });

      expect(result).toEqual({ reading: 'TAX_INCLUSIVE', amounts: [100, 100] });
    });

    it('puts a non-zero rounding remainder of a mixed reading on the largest line', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(10)],
        subtotal: 109.1,
        total: 120,
        tolerance: 0.01,
      });

      // 110 / 1.10 = 100.00; 10 x 109.10 / 120 = 9.09; the missing cent goes to the 110 line.
      expect(result).toEqual({ reading: 'TAX_INCLUSIVE', amounts: [100.01, 9.09] });
    });

    it('does not convert when the rounding remainder exceeds the tolerance (percentage misread)', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 21), line(110, 21)],
        subtotal: 200,
        total: 220,
        tolerance: 0.01,
      });

      // 110 / 1.21 = 90.91 per line: 18.18 short of the subtotal, so the percentages are wrong.
      expect(result).toEqual({ reading: 'UNMATCHED', amounts: [110, 110] });
    });

    it('accepts the rounding drift of several lines beyond the tolerance', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(4.24, 21), line(4.24, 21), line(4.24, 21), line(4.24, 21)],
        subtotal: 14.02,
        total: 16.96,
        tolerance: 0.01,
      });

      // 4.24 / 1.21 = 3.504 -> 3.50 per line, 14.00 in all: 0.02 short of the subtotal, half a
      // cent per line at most, so it is rounding; the first line (tie) takes it.
      expect(result).toEqual({ reading: 'TAX_INCLUSIVE', amounts: [3.52, 3.5, 3.5, 3.5] });
    });

    it('leaves a line without amount as null and out of the sums', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(null), line(110, 10)],
        subtotal: 200,
        total: 220,
        tolerance: 0.01,
      });

      expect(result).toEqual({ reading: 'TAX_INCLUSIVE', amounts: [100, null, 100] });
    });

    it('matches the total within the tolerance of the legal entity', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(110, 10)],
        subtotal: 200,
        total: 220.04,
        tolerance: 0.05,
      });

      expect(result.reading).toBe('TAX_INCLUSIVE');
    });

    it('does not match the total with a tolerance of one cent when it is two cents off', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(110, 10)],
        subtotal: 200,
        total: 220.02,
        tolerance: 0.01,
      });

      expect(result.reading).toBe('UNMATCHED');
    });
  });

  describe('the lines add up to neither', () => {
    it('keeps the amounts as read', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(50), line(30)],
        subtotal: 100,
        total: 121,
        tolerance: 0.01,
      });

      expect(result).toEqual({ reading: 'UNMATCHED', amounts: [50, 30] });
    });

    it.each([
      ['the subtotal', null, 121],
      ['the total', 100, null],
    ])('does not convert when %s was not read', (_name, subtotal, total) => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(121)],
        subtotal,
        total,
        tolerance: 0.01,
      });

      expect(result.reading).not.toBe('TAX_INCLUSIVE');
      expect(result.amounts).toEqual([121]);
    });
  });
});
