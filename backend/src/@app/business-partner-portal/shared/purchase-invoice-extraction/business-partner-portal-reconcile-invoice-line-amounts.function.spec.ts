import {
  businessPartnerPortalReconcileInvoiceLineAmounts as reconcileWithTaxes,
  type BusinessPartnerPortalReconcileInvoiceLineAmountsInput,
} from './business-partner-portal-reconcile-invoice-line-amounts.function.js';

// Most cases have no printed breakdown to prove a rounding method: the nets keep 4 decimals.
const businessPartnerPortalReconcileInvoiceLineAmounts = (
  input: Omit<BusinessPartnerPortalReconcileInvoiceLineAmountsInput, 'printedTaxes'> &
    Partial<Pick<BusinessPartnerPortalReconcileInvoiceLineAmountsInput, 'printedTaxes'>>,
) => reconcileWithTaxes({ printedTaxes: [], ...input });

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

      expect(result).toEqual({
        reading: 'AS_READ',
        amounts: [20, 80],
        converted: [false, false],
      });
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
    // NOVOTEL 2026/000001: lines 261.00, subtotal 237.27, tax 23.73 (VAT 10 %).
    const novotel = (taxRate: number | null) => ({
      lines: [line(110, taxRate), line(88, taxRate), line(63, taxRate)],
      subtotal: 237.27,
      total: 261,
      tolerance: 0.01,
    });

    it('converts each amount with the percentage of its line, keeping 4 decimals (BR-BPP-SUPPLIER-DOCUMENT-043)', () => {
      expect(businessPartnerPortalReconcileInvoiceLineAmounts(novotel(10))).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, 80, 57.2727],
        converted: [true, true, true],
      });
    });

    it('converts proportionally by subtotal / total when the lines carry no percentage', () => {
      expect(businessPartnerPortalReconcileInvoiceLineAmounts(novotel(null))).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [99.9989, 79.9991, 57.2721],
        converted: [true, true, true],
      });
    });

    it('moves no rounding remainder onto the largest line: the sum is rounded once by its reader', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(10), line(20), line(30.01)],
        subtotal: 50,
        total: 60.01,
        tolerance: 0.01,
      });

      // Proportional at 4 decimals: the sum is 49.9999, which rounds to the subtotal 50.00.
      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [8.3319, 16.6639, 25.0042],
        converted: [true, true, true],
      });
    });

    it('keeps a negative rounding remainder out of the largest line too', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(100), line(50), line(50.5)],
        subtotal: 180,
        total: 200.5,
        tolerance: 0.01,
      });

      // Proportional at 4 decimals: the sum is 180.0001, which rounds to the subtotal 180.00.
      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [89.7756, 44.8878, 45.3367],
        converted: [true, true, true],
      });
    });

    it('mixes both methods: lines with a percentage use it, the others the proportion', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(110)],
        subtotal: 200,
        total: 220,
        tolerance: 0.01,
      });

      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, 100],
        converted: [true, true],
      });
    });

    it('leaves the remainder of a mixed reading where the roundings put it', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(10)],
        subtotal: 109.1,
        total: 120,
        tolerance: 0.01,
      });

      // 110 / 1.10 = 100; 10 x 109.10 / 120 = 9.0917: the sum rounds to the subtotal 109.10.
      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, 9.0917],
        converted: [true, true],
      });
    });

    it('does not convert when the rounding remainder exceeds the tolerance (percentage misread)', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 21), line(110, 21)],
        subtotal: 200,
        total: 220,
        tolerance: 0.01,
      });

      // 110 / 1.21 = 90.91 per line: 18.18 short of the subtotal, so the percentages are wrong.
      expect(result).toEqual({
        reading: 'UNMATCHED',
        amounts: [110, 110],
        converted: [false, false],
      });
    });

    it('accepts the footer rounding of several lines beyond the tolerance', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(4.24, 21), line(4.24, 21), line(4.24, 21), line(4.24, 21)],
        subtotal: 14.02,
        total: 16.96,
        tolerance: 0.01,
      });

      // 4.24 / 1.21 = 3.5041 per line, 14.0164 in all: 0.0036 short of the subtotal, within half a
      // cent per line, so it is rounding and nothing is added to any line.
      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [3.5041, 3.5041, 3.5041, 3.5041],
        converted: [true, true, true, true],
      });
    });

    it('leaves a line without amount as null and out of the sums', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(null), line(110, 10)],
        subtotal: 200,
        total: 220,
        tolerance: 0.01,
      });

      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, null, 100],
        converted: [true, false, true],
      });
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

  describe('lines without percentage in a tax-inclusive reading', () => {
    it('leaves them as read when that makes the converted lines add up to the subtotal', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(110, 10), line(20)],
        subtotal: 220,
        total: 240,
        tolerance: 0.01,
      });

      // Proportional would turn the 20 into 18.33 and miss the subtotal; exempt keeps it at 20.
      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, 100, 20],
        converted: [true, true, false],
      });
    });

    it('converts a line with percentage at 4 decimals and leaves the exempt line as read', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(11.1, 10), line(50)],
        subtotal: 60.1,
        total: 61.1,
        tolerance: 0.01,
      });

      // 11.10 / 1.10 = 10.0909: the sum 60.0909 is 60.09 in cents, one cent from the subtotal 60.10, within the tolerance.
      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [10.0909, 50],
        converted: [true, false],
      });
    });

    it('tries leaving them as read first: when both attempts fit, the exempt result wins', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(1100, 10), line(0.1)],
        subtotal: 1000.1,
        total: 1100.1,
        tolerance: 0.01,
      });

      // Proportional would also fit (1000.01 + 0.09); the exempt attempt keeps the 0.1 as read.
      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [1000, 0.1],
        converted: [true, false],
      });
    });

    it('falls back to the proportional conversion when leaving them as read does not fit', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 10), line(110)],
        subtotal: 200,
        total: 220,
        tolerance: 0.01,
      });

      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, 100],
        converted: [true, true],
      });
    });

    it('converts proportionally when no line has a percentage', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110), line(110)],
        subtotal: 200,
        total: 220,
        tolerance: 0.01,
      });

      expect(result).toEqual({
        reading: 'TAX_INCLUSIVE',
        amounts: [100, 100],
        converted: [true, true],
      });
    });

    it('is unmatched when neither way fits', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [line(110, 21), line(20)],
        subtotal: 100,
        total: 130,
        tolerance: 0.01,
      });

      expect(result).toEqual({
        reading: 'UNMATCHED',
        amounts: [110, 20],
        converted: [false, false],
      });
    });

    it('keeps 4 decimals for a rate whose printed breakdown row has no base: Malpensa lines sum 6082.18', () => {
      const lines = [
        ...Array.from({ length: 58 }, () => line(87, 10)),
        ...Array.from({ length: 42 }, () => line(27, 10)),
        ...Array.from({ length: 58 }, () => line(2)),
        ...Array.from({ length: 4 }, () => line(87)),
        line(0),
      ];

      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines,
        subtotal: 6082.32,
        total: 6644,
        tolerance: 0.01,
      });

      const sum = result.amounts.reduce<number>((acc, amount) => acc + (amount ?? 0), 0);

      expect(result.reading).toBe('TAX_INCLUSIVE');
      expect(result.amounts.slice(0, 58)).toEqual(Array(58).fill(79.0909));
      expect(result.amounts.slice(58, 100)).toEqual(Array(42).fill(24.5455));
      expect(result.amounts.slice(100)).toEqual([...Array(58).fill(2), ...Array(4).fill(87), 0]);
      // The 14 cents the supplier's own method adds are not pushed onto any line.
      expect(Math.round(sum * 100) / 100).toBe(6082.18);
      expect(result.converted.filter(Boolean)).toHaveLength(100);
      expect(result.converted.slice(0, 100).every(Boolean)).toBe(true);
    });

    describe('the rounding method each rate proves (BR-BPP-SUPPLIER-DOCUMENT-043)', () => {
      // Malpensa Gestioni: the supplier rounds each line net to cents, so its printed base of the
      // 10 % rate (5618.32) is the sum of the cent nets; the exempt row is 464.00.
      const malpensaLines = () => [
        ...Array.from({ length: 58 }, () => line(87, 10)),
        ...Array.from({ length: 42 }, () => line(27, 10)),
        ...Array.from({ length: 58 }, () => line(2)),
        ...Array.from({ length: 4 }, () => line(87)),
        line(0),
      ];
      const malpensaTaxes = [
        { kind: 'TAX', rate: 10, taxableAmount: 5618.32 },
        { kind: 'TAX', rate: null, taxableAmount: 464 },
      ];
      const sumOf = (amounts: (number | null)[]) =>
        Math.round(amounts.reduce<number>((acc, amount) => acc + (amount ?? 0), 0) * 100) / 100;

      it('rounds each net to cents when only that method adds up to the printed base: sum 6082.32', () => {
        const result = businessPartnerPortalReconcileInvoiceLineAmounts({
          lines: malpensaLines(),
          subtotal: 6082.32,
          total: 6644,
          tolerance: 0.01,
          printedTaxes: malpensaTaxes,
        });

        expect(result.reading).toBe('TAX_INCLUSIVE');
        expect(result.amounts.slice(0, 58)).toEqual(Array(58).fill(79.09));
        expect(result.amounts.slice(58, 100)).toEqual(Array(42).fill(24.55));
        expect(sumOf(result.amounts)).toBe(6082.32);
      });

      it('keeps 4 decimals for Barcelo, whose printed bases the 4-decimal nets add up to', () => {
        const gross21 = [990, 990, 120, 120, 108, 108, 300, 300, -198];
        const gross10 = [560, 560, 360, 280.8, 1123.2, 1123.2, 280.8, -428.8];
        const result = businessPartnerPortalReconcileInvoiceLineAmounts({
          lines: [
            ...gross21.map((amount) => line(amount, 21)),
            ...gross10.map((amount) => line(amount, 10)),
          ],
          subtotal: 5853.81,
          total: 6697.2,
          tolerance: 0.01,
          printedTaxes: [
            { kind: 'TAX', rate: 10, taxableAmount: 3508.36 },
            { kind: 'TAX', rate: 21, taxableAmount: 2345.45 },
            { kind: 'TAX', rate: null, taxableAmount: -626.8 },
          ],
        });

        expect(result.amounts[0]).toBe(818.1818);
        expect(sumOf(result.amounts.slice(0, 9))).toBe(2345.45);
        expect(sumOf(result.amounts.slice(9))).toBe(3508.36);
      });

      it('keeps 4 decimals when both methods add up to the printed base', () => {
        // 3 x 87 at 10 %: the 4-decimal nets (79.0909) add up to 237.27 and so do the cent nets
        // (79.09), yet the nets differ between the two scales.
        const result = businessPartnerPortalReconcileInvoiceLineAmounts({
          lines: [line(87, 10), line(87, 10), line(87, 10)],
          subtotal: 237.27,
          total: 261,
          tolerance: 0.01,
          printedTaxes: [{ kind: 'TAX', rate: 10, taxableAmount: 237.27 }],
        });

        expect(result.amounts).toEqual([79.0909, 79.0909, 79.0909]);
      });

      it('chooses the method of each rate on its own', () => {
        // 10 %: cents prove it (58 x 87 -> 79.09); 21 %: the 4-decimal sum is the printed base.
        const result = businessPartnerPortalReconcileInvoiceLineAmounts({
          lines: [
            ...Array.from({ length: 58 }, () => line(87, 10)),
            ...[990, 990, 120, 120, 108, 108, 300, 300, -198].map((amount) => line(amount, 21)),
          ],
          subtotal: 6932.67,
          total: 7884,
          tolerance: 0.01,
          printedTaxes: [
            { kind: 'TAX', rate: 10, taxableAmount: 4587.22 },
            { kind: 'TAX', rate: 21, taxableAmount: 2345.45 },
          ],
        });

        expect(result.amounts[0]).toBe(79.09);
        expect(result.amounts[58]).toBe(818.1818);
      });

      it('ignores the rows that are not a tax (a withholding repeats the base of its tax)', () => {
        const result = businessPartnerPortalReconcileInvoiceLineAmounts({
          lines: malpensaLines(),
          subtotal: 6082.32,
          total: 6644,
          tolerance: 0.01,
          printedTaxes: [...malpensaTaxes, { kind: 'WITHHOLDING', rate: 10, taxableAmount: 1 }],
        });

        expect(result.amounts[0]).toBe(79.09);
      });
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

      expect(result).toEqual({
        reading: 'UNMATCHED',
        amounts: [50, 30],
        converted: [false, false],
      });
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

  describe('charges the summary prints as exempt (Malpensa Gestioni 2026/000012, reduced)', () => {
    // Synthetic reduction of the real invoice (162 lines): the raw OCR is not in the shared
    // database, so this keeps the same summary shape. Four cancellation charges of 87.00 sit in an
    // exempt base of 348.00 ("Escluso art.15"); the accommodation lines carry 10 % VAT and add up
    // to 87.00 gross, 79.09 net. Subtotal 427.09, tax 7.91, total 435.00.
    const accommodation = (taxRate: number | null) => [
      line(30, taxRate),
      line(27, taxRate),
      line(30, taxRate),
    ];
    const cancellations = (taxRate: number | null) => [
      line(87, taxRate),
      line(87, taxRate),
      line(87, taxRate),
      line(87, taxRate),
    ];
    const footer = { subtotal: 427.09, total: 435, tolerance: 0.01 };

    it('converts only the accommodation when the cancellations carry no percentage (path 2a)', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [...cancellations(null), ...accommodation(10)],
        ...footer,
      });

      expect(result.reading).toBe('TAX_INCLUSIVE');
      expect(result.amounts).toEqual([87, 87, 87, 87, 27.2727, 24.5455, 27.2727]);
      expect(result.converted).toEqual([false, false, false, false, true, true, true]);
      expect(result.amounts.slice(4).reduce<number>((acc, amount) => acc + amount!, 0)).toBeCloseTo(
        79.09,
        2,
      );
    });

    it('does not reach the exempt reading when the cancellations are read at 10 %', () => {
      const result = businessPartnerPortalReconcileInvoiceLineAmounts({
        lines: [...cancellations(10), ...accommodation(10)],
        ...footer,
      });

      expect(result.reading).toBe('UNMATCHED');
      expect(result.converted).toEqual(Array(7).fill(false));
    });
  });
});
