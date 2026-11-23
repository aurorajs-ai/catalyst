import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { businessPartnerPortalValidateLineTaxCorrections } from './business-partner-portal-validate-line-tax-corrections.function.js';

// Malpensa Gestioni 2026/000012, reduced to 7 lines (the raw OCR is not in the shared database):
// four cancellation charges of 87.00 in an exempt base of 348.00 ("Escluso art.15") and three
// accommodation lines at 10 % that add up to 87.00 gross, 79.09 net. Subtotal 427.09, tax 7.91,
// total 435.00. Step 1 read the cancellations at 10 %, so the conversion found no match and the
// lines were stored as printed, with the tax on top of it.
const tax = (percentage: number): BusinessPartnerPortalPurchaseTax => ({
  id: `vat-${percentage}`,
  code: `VAT${percentage}`,
  percentage,
  category: 'STANDARD_VAT',
  administrativeAreaLevel1Id: null,
  fiscalPositionIds: [],
});

const printedLine = (amount: number, taxRate: number | null) => ({
  quantity: 1,
  unitPrice: amount,
  discountAmount: 0,
  discountPercent: 0,
  amount,
  taxRate,
});

const AMOUNTS = [87, 87, 87, 87, 30, 27, 30];
const printed = {
  lines: AMOUNTS.map((amount) => printedLine(amount, 10)),
  subtotal: 427.09,
  total: 435,
  taxes: [
    { kind: 'TAX', rate: 10, taxableAmount: 79.09, taxAmount: 7.91 },
    { kind: 'TAX', rate: null, taxableAmount: 348, taxAmount: 0 },
  ],
};
const positions = AMOUNTS.map((amount, index) => ({
  positionNumber: index + 1,
  positionTotal: amount,
  taxRate: 10,
  stepOnePositionTotal: amount,
  stepOneTaxRate: 10,
}));
const cancellations = [1, 2, 3, 4].map((positionNumber) => ({
  positionNumber,
  to: null,
  evidence: 'Cancellation Chg 87,00',
}));

const validate = (
  overrides: Partial<Parameters<typeof businessPartnerPortalValidateLineTaxCorrections>[0]> = {},
) =>
  businessPartnerPortalValidateLineTaxCorrections({
    corrections: cancellations,
    catalog: [tax(4), tax(10), tax(22)],
    printed,
    tolerances: { rowAmountTolerance: 0.01, totalAmountTolerance: 0.01 },
    positions,
    ...overrides,
  });

describe('businessPartnerPortalValidateLineTaxCorrections', () => {
  describe('the set holds', () => {
    it('accepts the cent nets of a supplier that rounds each line: the base sums to the printed 6082.32 (BR-BPP-SUPPLIER-DOCUMENT-043)', () => {
      // Malpensa Gestioni: 58 x 87 and 42 x 27 at 10 %, 62 exempt lines, one of 0.
      const lines = [
        ...Array.from({ length: 58 }, () => printedLine(87, 10)),
        ...Array.from({ length: 42 }, () => printedLine(27, 10)),
        ...Array.from({ length: 58 }, () => printedLine(2, null)),
        ...Array.from({ length: 4 }, () => printedLine(87, null)),
        printedLine(0, null),
      ];
      const stored = lines.map((line, index) => {
        const total =
          line.taxRate === null ? line.amount : Math.round((line.amount / 1.1) * 1e4) / 1e4;

        return {
          positionNumber: index + 1,
          positionTotal: total,
          taxRate: line.taxRate,
          stepOnePositionTotal: total,
          stepOneTaxRate: line.taxRate,
        };
      });

      const result = validate({
        corrections: [{ positionNumber: 163, to: null, evidence: 'Exempt' }],
        printed: {
          lines,
          subtotal: 6082.32,
          total: 6644,
          taxes: [
            { kind: 'TAX', rate: 10, taxableAmount: 5618.32, taxAmount: 561.68 },
            { kind: 'TAX', rate: null, taxableAmount: 464, taxAmount: 0 },
          ],
        },
        positions: stored,
      });

      expect(result.isApplied).toBe(true);
      expect(result.isApplied && result.positions[0]).toMatchObject({
        positionNumber: 1,
        columns: { positionTotal: 79.09 },
      });
    });

    it('leaves a line alone when its stored 4-decimal net already equals the repeated conversion (BR-BPP-SUPPLIER-DOCUMENT-043)', () => {
      const stored = [27.2727, 24.5455, 27.2727];
      const result = validate({
        positions: positions.map((position, index) =>
          index >= 4
            ? {
                ...position,
                positionTotal: stored[index - 4],
                stepOnePositionTotal: stored[index - 4],
              }
            : position,
        ),
      });

      expect(result).toEqual({
        isApplied: true,
        positions: [1, 2, 3, 4].map((positionNumber) => ({
          positionNumber,
          tax: { from: 10, to: null },
          columns: null,
          taxAmount: null,
        })),
      });
    });

    it('applies it: the cancellations lose the tax and the conversion of the accommodation is repeated (path 2a)', () => {
      expect(validate()).toEqual({
        isApplied: true,
        positions: [
          { positionNumber: 1, tax: { from: 10, to: null }, columns: null, taxAmount: null },
          { positionNumber: 2, tax: { from: 10, to: null }, columns: null, taxAmount: null },
          { positionNumber: 3, tax: { from: 10, to: null }, columns: null, taxAmount: null },
          { positionNumber: 4, tax: { from: 10, to: null }, columns: null, taxAmount: null },
          {
            positionNumber: 5,
            tax: null,
            columns: {
              unitPrice: 27.2727,
              subtotal: 27.2727,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 27.2727,
            },
            taxAmount: 2.7273,
          },
          {
            positionNumber: 6,
            tax: null,
            columns: {
              unitPrice: 24.5455,
              subtotal: 24.5455,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 24.5455,
            },
            taxAmount: 2.4546,
          },
          {
            positionNumber: 7,
            tax: null,
            columns: {
              unitPrice: 27.2727,
              subtotal: 27.2727,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 27.2727,
            },
            taxAmount: 2.7273,
          },
        ],
      });
    });

    // BR-BPP-SUPPLIER-DOCUMENT-039: the repeated conversion keeps the gross price and the discount
    // of the line (printed 110.00 - 22.00 = 88.00 with 10 % tax included, net 80.00).
    it('repeats the conversion of a discounted line without resetting its gross price and discount', () => {
      const discounted = {
        quantity: 1,
        unitPrice: 110,
        discountAmount: 22,
        discountPercent: 0,
        amount: 88,
        taxRate: 10,
      };
      const result = validate({
        corrections: [{ positionNumber: 2, to: null, evidence: 'Cancellation 50,00' }],
        printed: {
          lines: [discounted, printedLine(50, 10)],
          subtotal: 130,
          total: 138,
          taxes: [
            { kind: 'TAX', rate: 10, taxableAmount: 80, taxAmount: 8 },
            { kind: 'TAX', rate: null, taxableAmount: 50, taxAmount: 0 },
          ],
        },
        positions: [
          { ...positions[0]!, positionTotal: 88, stepOnePositionTotal: 88 },
          { ...positions[1]!, positionTotal: 50, stepOnePositionTotal: 50 },
        ],
      });

      expect(result).toMatchObject({ isApplied: true });
      expect(result.isApplied && result.positions[0]).toEqual({
        positionNumber: 1,
        tax: null,
        columns: {
          unitPrice: 100,
          subtotal: 100,
          discountAmount: 20,
          discountPercent: 0,
          positionTotal: 80,
        },
        taxAmount: 8,
      });
    });

    it('validates the lines without a correction with the rate they store, not the printed one', () => {
      // Tax-inclusive invoice whose lines print no rate: creation deduced 10 % for both, and the
      // review cancels the second one. 110 / 1.10 + 87 exempt = 187 = subtotal; 187 + 10 = 197.
      const result = validate({
        corrections: [{ positionNumber: 2, to: null, evidence: 'Cancellation Chg 87,00' }],
        catalog: [tax(10)],
        printed: {
          lines: [printedLine(110, null), printedLine(87, null)],
          subtotal: 187,
          total: 197,
          taxes: [
            { kind: 'TAX', rate: 10, taxableAmount: 100, taxAmount: 10 },
            { kind: 'TAX', rate: null, taxableAmount: 87, taxAmount: 0 },
          ],
        },
        positions: [110, 87].map((amount, index) => ({
          positionNumber: index + 1,
          positionTotal: amount,
          taxRate: 10,
          stepOnePositionTotal: amount,
          stepOneTaxRate: 10,
        })),
      });

      expect(result.isApplied).toBe(true);
    });

    describe('an invoice with a withholding (BR-BPP-PURCHASE-INVOICE-HEADER-074)', () => {
      // One line of `net` at 10 % corrected to 21 %, plus a 15 % withholding row. The base of a
      // row gives the sign and the printed amount only the magnitude.
      const withWithholding = (input: {
        net: number;
        total: number;
        taxAmount: number;
        withholdingAmount: number;
        withholdingBase: number | null;
      }) =>
        validate({
          corrections: [{ positionNumber: 1, to: 21, evidence: '' }],
          catalog: [tax(10), tax(21)],
          printed: {
            lines: [printedLine(input.net, 10)],
            subtotal: input.net,
            total: input.total,
            taxes: [
              { kind: 'TAX', rate: 21, taxableAmount: input.net, taxAmount: input.taxAmount },
              {
                kind: 'WITHHOLDING',
                rate: 15,
                taxableAmount: input.withholdingBase,
                taxAmount: input.withholdingAmount,
              },
            ],
          },
          positions: [
            {
              positionNumber: 1,
              positionTotal: input.net,
              taxRate: 10,
              stepOnePositionTotal: input.net,
              stepOneTaxRate: 10,
            },
          ],
        });

      // 100 + 21 % VAT - 15 % IRPF = 106.
      const invoice = { net: 100, total: 106, taxAmount: 21 };

      it('subtracts a withholding printed positive', () => {
        expect(
          withWithholding({ ...invoice, withholdingAmount: 15, withholdingBase: 100 }).isApplied,
        ).toBe(true);
      });

      it('subtracts a withholding printed negative', () => {
        expect(
          withWithholding({ ...invoice, withholdingAmount: -15, withholdingBase: 100 }).isApplied,
        ).toBe(true);
      });

      it('subtracts the absolute amount of a withholding that has no base', () => {
        expect(
          withWithholding({ ...invoice, withholdingAmount: 15, withholdingBase: null }).isApplied,
        ).toBe(true);
        expect(
          withWithholding({ ...invoice, withholdingAmount: -15, withholdingBase: 0 }).isApplied,
        ).toBe(true);
      });

      // A credit note: the bases are negative, so the VAT is negative and the withholding adds
      // back; whatever sign the amounts were printed with, the result is -100 - 21 + 15 = -106.
      describe('a credit note (negative bases)', () => {
        const credit = { net: -100, total: -106 };

        it.each([21, -21])('signs a tax printed as %s with its negative base', (taxAmount) => {
          expect(
            withWithholding({
              ...credit,
              taxAmount,
              withholdingAmount: 15,
              withholdingBase: -100,
            }).isApplied,
          ).toBe(true);
        });

        it.each([15, -15])(
          'signs a withholding printed as %s with its negative base',
          (withholdingAmount) => {
            expect(
              withWithholding({
                ...credit,
                taxAmount: -21,
                withholdingAmount,
                withholdingBase: -100,
              }).isApplied,
            ).toBe(true);
          },
        );
      });
    });

    it('applies a correction to another percentage of the catalog', () => {
      const result = validate({
        corrections: [{ positionNumber: 1, to: 22, evidence: '' }],
        printed: {
          ...printed,
          lines: [printedLine(122, 10)],
          subtotal: 100,
          total: 122,
          taxes: [{ kind: 'TAX', rate: 22, taxableAmount: 100, taxAmount: 22 }],
        },
        positions: [
          {
            positionNumber: 1,
            positionTotal: 122,
            taxRate: 10,
            stepOnePositionTotal: 122,
            stepOneTaxRate: 10,
          },
        ],
      });

      expect(result).toEqual({
        isApplied: true,
        positions: [
          {
            positionNumber: 1,
            tax: { from: 10, to: 22 },
            columns: {
              unitPrice: 100,
              subtotal: 100,
              discountAmount: 0,
              discountPercent: 0,
              positionTotal: 100,
            },
            taxAmount: 22,
          },
        ],
      });
    });

    it('carries the amount of the tax row when only the percentage changes: the stored total x the new rate', () => {
      const result = validate({
        corrections: [{ positionNumber: 1, to: 21, evidence: 'VAT 21%' }],
        catalog: [tax(10), tax(21)],
        printed: {
          lines: [printedLine(100, null)],
          subtotal: 100,
          total: 121,
          taxes: [{ kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 }],
        },
        positions: [
          {
            positionNumber: 1,
            positionTotal: 100,
            taxRate: 10,
            stepOnePositionTotal: 100,
            stepOneTaxRate: 10,
          },
        ],
      });

      expect(result).toEqual({
        isApplied: true,
        positions: [{ positionNumber: 1, tax: { from: 10, to: 21 }, columns: null, taxAmount: 21 }],
      });
    });

    it('accepts a row base within the row tolerance of the legal entity', () => {
      const result = validate({
        printed: {
          ...printed,
          taxes: [
            { kind: 'TAX', rate: 10, taxableAmount: 79.09, taxAmount: 7.91 },
            { kind: 'TAX', rate: null, taxableAmount: 348.04, taxAmount: 0 },
          ],
        },
        tolerances: { rowAmountTolerance: 0.05, totalAmountTolerance: 0.05 },
      });

      expect(result.isApplied).toBe(true);
    });

    it('applies nothing and needs nothing when the review proposes no correction', () => {
      expect(validate({ corrections: [], catalog: null, printed: null })).toEqual({
        isApplied: true,
        positions: [],
      });
    });
  });

  describe('one condition fails: nothing is applied', () => {
    const rejected = (
      overrides: Parameters<typeof validate>[0],
      cause: string,
      detail?: RegExp,
    ) => {
      const result = validate(overrides);

      expect(result).toMatchObject({ isApplied: false, cause });
      if (detail && result.isApplied === false) expect(result.detail).toMatch(detail);
    };

    it('has no supplier (no catalog)', () => {
      rejected({ catalog: null }, 'NO_SUPPLIER');
    });

    it('has no printed figures', () => {
      rejected({ printed: null }, 'NO_PRINTED_FIGURES');
    });

    it('has printed lines that are not the stored positions', () => {
      rejected({ printed: { ...printed, lines: printed.lines.slice(1) } }, 'NO_PRINTED_FIGURES');
    });

    it('corrects a position the invoice does not have', () => {
      rejected(
        { corrections: [{ positionNumber: 9, to: null, evidence: '' }] },
        'UNKNOWN_POSITION',
        /9/,
      );
    });

    it('proposes a percentage that is not in the catalog', () => {
      rejected(
        { corrections: [{ positionNumber: 1, to: 21, evidence: '' }] },
        'TAX_NOT_IN_CATALOG',
        /21/,
      );
    });

    it('proposes 13.52 %, which no catalog has (AC 5)', () => {
      rejected(
        { corrections: [{ positionNumber: 1, to: 13.52, evidence: '' }] },
        'TAX_NOT_IN_CATALOG',
        /13\.52/,
      );
    });

    it('does not make the lines add up to the printed subtotal or total again', () => {
      // Only three of the four cancellations lose the tax: the lines match neither total.
      rejected({ corrections: cancellations.slice(0, 3) }, 'CONVERSION_UNMATCHED');
    });

    it('leaves a row base outside the row tolerance of its printed summary row', () => {
      rejected(
        {
          printed: {
            ...printed,
            taxes: [
              { kind: 'TAX', rate: 10, taxableAmount: 79.09, taxAmount: 7.91 },
              { kind: 'TAX', rate: null, taxableAmount: 300, taxAmount: 0 },
            ],
          },
        },
        'ROW_BASE_MISMATCH',
        /300/,
      );
    });

    it('leaves a rate of the lines that the printed summary does not have', () => {
      rejected(
        {
          printed: {
            ...printed,
            taxes: [{ kind: 'TAX', rate: null, taxableAmount: 348, taxAmount: 0 }],
          },
        },
        'ROW_BASE_MISMATCH',
      );
    });

    it('does not add up base + tax to the printed total', () => {
      rejected(
        {
          printed: {
            ...printed,
            taxes: [
              { kind: 'TAX', rate: 10, taxableAmount: 79.09, taxAmount: 9.91 },
              { kind: 'TAX', rate: null, taxableAmount: 348, taxAmount: 0 },
            ],
          },
        },
        'TOTAL_MISMATCH',
      );
    });

    it('would change a position whose tax a person already corrected', () => {
      rejected(
        {
          positions: positions.map((position) =>
            position.positionNumber === 2 ? { ...position, taxRate: 22 } : position,
          ),
        },
        'HUMAN_CORRECTION',
        /2/,
      );
    });

    it('would change a position whose amount a person already corrected', () => {
      rejected(
        {
          positions: positions.map((position) =>
            position.positionNumber === 5 ? { ...position, positionTotal: 29 } : position,
          ),
        },
        'HUMAN_CORRECTION',
        /5/,
      );
    });
  });
});
