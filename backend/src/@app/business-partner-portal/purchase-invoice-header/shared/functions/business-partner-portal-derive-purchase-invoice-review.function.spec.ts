import { BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum as EventType } from '@api/graphql.js';
import type { BusinessPartnerPortalDoubtReviewAction } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import {
  businessPartnerPortalDerivePurchaseInvoiceReview,
  type BusinessPartnerPortalDerivePurchaseInvoiceReviewInput,
} from './business-partner-portal-derive-purchase-invoice-review.function.js';

const tax = (
  overrides: Partial<BusinessPartnerPortalPurchaseTax> & { id: string },
): BusinessPartnerPortalPurchaseTax => ({
  code: overrides.id.toUpperCase(),
  percentage: 21,
  category: 'STANDARD_VAT',
  administrativeAreaLevel1Id: null,
  fiscalPositionIds: [],
  ...overrides,
});

const VAT_21 = tax({ id: 'vat-21' });
const VAT_10 = tax({ id: 'vat-10', percentage: 10 });
const IRPF_15 = tax({ id: 'irpf-15', percentage: 15, category: 'WITHHOLDING' });
const PASS_THROUGH = tax({ id: 'suplido', percentage: 0, category: 'PASS_THROUGH' });

/** The amounts of a line the builder already computed: a bare amount with quantity 1 and no discount. */
const amounts = (total: number) => ({
  quantity: 1,
  unitPrice: total,
  subtotal: total,
  discountPercent: 0,
  discountAmount: 0,
  positionTotal: total,
});

/** One line of 100 with VAT 21 % and a read total of 121: consistent, so each test breaks one thing. */
const baseInput = (
  overrides: Partial<BusinessPartnerPortalDerivePurchaseInvoiceReviewInput> = {},
): BusinessPartnerPortalDerivePurchaseInvoiceReviewInput => ({
  header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 121 },
  positions: [{ id: 'pos-1', ...amounts(100), taxes: [{ id: 'ptx-1', taxId: 'vat-21' }] }],
  manualAmounts: [],
  stored: { positionTaxes: [], breakdowns: [] },
  readBreakdowns: [],
  supplier: { administrativeAreaLevel1Id: null },
  legalEntity: {
    sendWithUnmatchedTaxes: false,
    sendWithAmbiguousTaxes: false,
    rowAmountTolerance: 0.02,
    totalAmountTolerance: 0.1,
  },
  catalog: [VAT_21, VAT_10, IRPF_15, PASS_THROUGH],
  supplierTin: { read: null, master: null },
  customerTin: { hasLegalEntity: true, read: null, master: null },
  doubt: { reasons: [], review: null },
  ...overrides,
});

const codes = (result: { warnings: { code: EventType }[] }) =>
  result.warnings.map((warning) => warning.code);

describe('businessPartnerPortalDerivePurchaseInvoiceReview', () => {
  describe('line amounts (BR-BPP-PURCHASE-INVOICE-HEADER-084)', () => {
    const discounted = {
      quantity: 2,
      unitPrice: 50,
      subtotal: 100,
      discountPercent: 10,
      discountAmount: 10,
      positionTotal: 90,
    };

    it('returns the computed amounts of each line next to its taxes', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          positions: [{ id: 'pos-1', ...discounted, taxes: [{ id: 'ptx-1', taxId: 'vat-21' }] }],
        }),
      );

      expect(result.positions[0]).toMatchObject(discounted);
    });

    it('taxes and totals the line by its computed positionTotal, not by the subtotal', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          positions: [{ id: 'pos-1', ...discounted, taxes: [{ id: 'ptx-1', taxId: 'vat-21' }] }],
        }),
      );

      // 90 x 21 % = 18.9; a base of 100 would give 21
      expect(result.positions[0].taxes[0].amount).toBe(18.9);
      expect(result.taxBreakdowns[0]).toMatchObject({ base: 90, amount: 18.9 });
      expect(result.subtotal).toBe(90);
      expect(result.totalAmount).toBe(108.9);
    });
  });

  describe('Barcelo 2026/000031: 4-decimal lines, one rounding in the footer (BR-BPP-PURCHASE-INVOICE-HEADER-085)', () => {
    // The lines as the extraction stores them: the tax-included print divided by 1 + rate, at 4
    // decimals. Printed taxable bases 2345.45 and 3508.36, printed taxes 492.55 and 350.84.
    const net = (printed: number, rate: number) =>
      Math.round((printed / (1 + rate / 100)) * 1e4) / 1e4;
    const lines = [
      ...[990, 990, 120, 120, 108, 108, 300, 300, -198].map((printed) => ({
        total: net(printed, 21),
        taxId: 'vat-21',
      })),
      ...[560, 560, 360, 280.8, 1123.2, 1123.2, 280.8, -428.8].map((printed) => ({
        total: net(printed, 10),
        taxId: 'vat-10',
      })),
    ];
    const result = businessPartnerPortalDerivePurchaseInvoiceReview(
      baseInput({
        header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 6697.2 },
        positions: lines.map(({ total, taxId }, index) => ({
          id: `pos-${index}`,
          ...amounts(total),
          taxes: [{ id: `ptx-${index}`, taxId }],
        })),
      }),
    );

    it('derives the breakdown base and amount of each rate as the invoice prints them', () => {
      expect(result.taxBreakdowns).toMatchObject([
        { key: 'vat-21', base: 2345.45, amount: 492.55 },
        { key: 'vat-10', base: 3508.36, amount: 350.84 },
      ]);
    });

    it('keeps each line at 4 decimals and each line tax with its fraction of a cent', () => {
      expect(result.positions[0]).toMatchObject({ positionTotal: 818.1818 });
      expect(result.positions[0].taxes[0].amount).toBe(171.8182);
    });

    it('sums the per-type groups, each rounded once: the subtotal and total the invoice prints', () => {
      // 3508.36 + 2345.45; one rounding of the 5853.8181 sum of every line would give 5853.82.
      expect(result.subtotal).toBe(5853.81);
      expect(result.taxAmount).toBe(843.39);
      expect(result.totalAmount).toBe(6697.2);
    });

    it('raises no false mismatch for the 4-decimal line taxes', () => {
      expect(codes(result)).toEqual([]);
    });
  });

  describe('line taxes', () => {
    it('derives the amount as line amount x percentage at 4 decimals', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          positions: [
            { id: 'pos-1', ...amounts(33.33), taxes: [{ id: 'ptx-1', taxId: 'vat-21' }] },
          ],
        }),
      );

      // 33.33 x 21 / 100 = 6.9993: the cent rounding happens once, on the sum of the lines
      expect(result.positions[0].taxes).toEqual([
        { id: 'ptx-1', taxId: 'vat-21', label: null, percentage: 21, amount: 6.9993 },
      ]);
    });

    it('takes the percentage from the catalog, never from the stored row', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          stored: {
            positionTaxes: [{ id: 'ptx-1', taxId: 'vat-21', percentage: 4, label: 'old' }],
            breakdowns: [],
          },
        }),
      );

      expect(result.positions[0].taxes[0]).toMatchObject({
        percentage: 21,
        amount: 21,
        label: null,
      });
    });

    it('keeps the stored percentage and label of an unmatched row (no taxId)', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          positions: [{ id: 'pos-1', ...amounts(200), taxes: [{ id: 'ptx-1', taxId: null }] }],
          stored: {
            positionTaxes: [{ id: 'ptx-1', taxId: null, percentage: 7, label: 'Tasa local' }],
            breakdowns: [],
          },
        }),
      );

      expect(result.positions[0].taxes).toEqual([
        { id: 'ptx-1', taxId: null, label: 'Tasa local', percentage: 7, amount: 14 },
      ]);
    });
  });

  describe('breakdown', () => {
    it('groups the lines carrying the same tax into one row with the derived base', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 181.5 },
          positions: [
            { id: 'pos-1', ...amounts(100), taxes: [{ id: 'a', taxId: 'vat-21' }] },
            { id: 'pos-2', ...amounts(50), taxes: [{ id: 'b', taxId: 'vat-21' }] },
            { id: 'pos-3', ...amounts(10), taxes: [{ id: 'c', taxId: 'vat-10' }] },
          ],
        }),
      );

      expect(result.taxBreakdowns).toEqual([
        { key: 'vat-21', taxId: 'vat-21', label: null, percentage: 21, base: 150, amount: 31.5 },
        { key: 'vat-10', taxId: 'vat-10', label: null, percentage: 10, base: 10, amount: 1 },
      ]);
    });

    it('keys a row without a catalog tax by UNMATCHED:<percentage>', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          positions: [{ id: 'pos-1', ...amounts(100), taxes: [{ id: 'ptx-1', taxId: null }] }],
          stored: {
            positionTaxes: [{ id: 'ptx-1', taxId: null, percentage: 7, label: 'Tasa local' }],
            breakdowns: [],
          },
        }),
      );

      expect(result.taxBreakdowns).toEqual([
        {
          key: 'UNMATCHED:7',
          taxId: null,
          label: 'Tasa local',
          percentage: 7,
          base: 100,
          amount: 7,
        },
      ]);
    });

    it('automatic mode ignores the manual amounts and the stored amount', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          manualAmounts: [{ key: 'vat-21', amount: 99 }],
          stored: {
            positionTaxes: [],
            breakdowns: [{ taxId: 'vat-21', percentage: 21, label: null, amount: 50 }],
          },
        }),
      );

      expect(result.taxBreakdowns[0].amount).toBe(21);
    });

    it('manual mode takes the amount of the payload for the key', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 121.01 },
          manualAmounts: [{ key: 'vat-21', amount: 21.01 }],
          stored: {
            positionTaxes: [],
            breakdowns: [{ taxId: 'vat-21', percentage: 21, label: null, amount: 50 }],
          },
        }),
      );

      expect(result.taxBreakdowns[0].amount).toBe(21.01);
    });

    it('manual mode starts from the stored amount of the same key when the payload has none', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 121.01 },
          stored: {
            positionTaxes: [],
            breakdowns: [{ taxId: 'vat-21', percentage: 21, label: null, amount: 21.01 }],
          },
        }),
      );

      expect(result.taxBreakdowns[0].amount).toBe(21.01);
    });

    it('manual mode falls back to base x percentage for a tax with no payload and no stored row', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 121 },
          stored: {
            positionTaxes: [],
            breakdowns: [{ taxId: 'vat-10', percentage: 10, label: null, amount: 3 }],
          },
        }),
      );

      expect(result.taxBreakdowns[0].amount).toBe(21);
    });

    it('matches a stored unmatched breakdown row by its UNMATCHED key', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 107.5 },
          positions: [{ id: 'pos-1', ...amounts(100), taxes: [{ id: 'ptx-1', taxId: null }] }],
          stored: {
            positionTaxes: [{ id: 'ptx-1', taxId: null, percentage: 7, label: null }],
            breakdowns: [{ taxId: null, percentage: 7, label: null, amount: 7.5 }],
          },
        }),
      );

      expect(result.taxBreakdowns[0]).toMatchObject({ key: 'UNMATCHED:7', amount: 7.5 });
    });
  });

  describe('totals', () => {
    it('subtotal is the sum of the lines and the total is derived, whatever total the document read', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 130 },
          positions: [
            { id: 'pos-1', ...amounts(60), taxes: [{ id: 'a', taxId: 'vat-21' }] },
            { id: 'pos-2', ...amounts(40), taxes: [{ id: 'b', taxId: 'vat-21' }] },
          ],
        }),
      );

      expect(result.subtotal).toBe(100);
      expect(result.taxAmount).toBe(21);
      expect(result.totalAmount).toBe(121);
    });

    it('a manual breakdown amount changes the tax amount and the total', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 121 },
          manualAmounts: [{ key: 'vat-21', amount: 25 }],
        }),
      );

      expect(result.taxAmount).toBe(25);
      expect(result.totalAmount).toBe(125);
    });

    it('with manual amounts off the typed amounts are ignored: calculated amounts and total', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 121 },
          manualAmounts: [{ key: 'vat-21', amount: 25 }],
          stored: {
            positionTaxes: [],
            breakdowns: [{ taxId: 'vat-21', percentage: 21, label: null, amount: 25 }],
          },
        }),
      );

      expect(result.taxBreakdowns[0].amount).toBe(21);
      expect(result.totalAmount).toBe(121);
    });

    it('the total is derived even when the document read none, and then there is no total warning', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: null },
        }),
      );

      expect(result.totalAmount).toBe(121);
      expect(codes(result)).not.toContain(EventType.TOTAL_AMOUNT_MISMATCH);
    });

    it('leaves a pass-through line out of the subtotal and adds its amount (= base) to the total', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 141 },
          positions: [
            { id: 'pos-1', ...amounts(100), taxes: [{ id: 'a', taxId: 'vat-21' }] },
            { id: 'pos-2', ...amounts(20), taxes: [{ id: 'b', taxId: 'suplido' }] },
          ],
        }),
      );

      expect(result.subtotal).toBe(100);
      expect(result.taxBreakdowns).toEqual([
        { key: 'vat-21', taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21 },
        { key: 'suplido', taxId: 'suplido', label: null, percentage: 0, base: 20, amount: 20 },
      ]);
      expect(result.taxAmount).toBe(41);
      expect(result.totalAmount).toBe(141);
      expect(result.warnings).toEqual([]);
    });

    it('a pass-through row keeps amount = base in manual mode whatever the payload says', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 141 },
          positions: [
            { id: 'pos-1', ...amounts(100), taxes: [{ id: 'a', taxId: 'vat-21' }] },
            { id: 'pos-2', ...amounts(20), taxes: [{ id: 'b', taxId: 'suplido' }] },
          ],
          manualAmounts: [{ key: 'suplido', amount: 5 }],
        }),
      );

      expect(result.taxBreakdowns.find((row) => row.key === 'suplido')?.amount).toBe(20);
    });

    it('subtracts a withholding from the signed tax amount', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 106 },
          positions: [
            {
              id: 'pos-1',
              ...amounts(100),
              taxes: [
                { id: 'a', taxId: 'vat-21' },
                { id: 'b', taxId: 'irpf-15' },
              ],
            },
          ],
        }),
      );

      expect(result.taxBreakdowns.map((row) => row.amount)).toEqual([21, 15]);
      expect(result.taxAmount).toBe(6);
      expect(result.totalAmount).toBe(106);
      expect(result.warnings).toEqual([]);
    });

    it('signs a credit line by its base: VAT adds -21, the withholding adds +15', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: -106 },
          positions: [
            {
              id: 'pos-1',
              ...amounts(-100),
              taxes: [
                { id: 'a', taxId: 'vat-21' },
                { id: 'b', taxId: 'irpf-15' },
              ],
            },
          ],
        }),
      );

      expect(result.taxBreakdowns.map((row) => row.amount)).toEqual([-21, -15]);
      expect(result.taxAmount).toBe(-6);
      expect(result.totalAmount).toBe(-106);
      expect(result.warnings).toEqual([]);
    });

    it('nets a credit line against an invoice line carrying the same VAT', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 95.5 },
          positions: [
            { id: 'pos-1', ...amounts(100), taxes: [{ id: 'a', taxId: 'vat-10' }] },
            { id: 'pos-2', ...amounts(-13.18), taxes: [{ id: 'b', taxId: 'vat-10' }] },
          ],
        }),
      );

      expect(result.taxBreakdowns).toEqual([
        { key: 'vat-10', taxId: 'vat-10', label: null, percentage: 10, base: 86.82, amount: 8.68 },
      ]);
      expect(result.taxAmount).toBe(8.68);
      expect(result.totalAmount).toBe(95.5);
      expect(result.warnings).toEqual([]);
    });

    it('considers every candidate for an unmatched row on a negative base: ambiguous', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: null },
          positions: [{ id: 'pos-1', ...amounts(-100), taxes: [{ id: 'a', taxId: null }] }],
          stored: {
            positionTaxes: [{ id: 'a', taxId: null, percentage: 15, label: null }],
            breakdowns: [],
          },
          catalog: [VAT_21, IRPF_15, tax({ id: 'vat-15', percentage: 15 })],
        }),
      );

      expect(codes(result)).toContain(EventType.TAX_AMBIGUOUS);
      expect(codes(result)).not.toContain(EventType.TAX_UNMATCHED);
    });

    it('carries the ambiguous flag of the legal entity into the TAX_AMBIGUOUS warning', () => {
      const ambiguousInput = (sendWithAmbiguousTaxes: boolean) =>
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: null },
          positions: [{ id: 'pos-1', ...amounts(-100), taxes: [{ id: 'a', taxId: null }] }],
          stored: {
            positionTaxes: [{ id: 'a', taxId: null, percentage: 15, label: null }],
            breakdowns: [],
          },
          catalog: [VAT_21, IRPF_15, tax({ id: 'vat-15', percentage: 15 })],
          legalEntity: { ...baseInput().legalEntity, sendWithAmbiguousTaxes },
        });
      const sentOf = (
        result: ReturnType<typeof businessPartnerPortalDerivePurchaseInvoiceReview>,
      ) => result.warnings.find((w) => w.code === EventType.TAX_AMBIGUOUS)?.detail.sent;

      expect(sentOf(businessPartnerPortalDerivePurchaseInvoiceReview(ambiguousInput(true)))).toBe(
        true,
      );
      expect(sentOf(businessPartnerPortalDerivePurchaseInvoiceReview(ambiguousInput(false)))).toBe(
        false,
      );
    });

    it('an invoice without taxes expects subtotal as total', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 100 },
          positions: [{ id: 'pos-1', ...amounts(100), taxes: [] }],
        }),
      );

      expect(result.taxBreakdowns).toEqual([]);
      expect(result.taxAmount).toBe(0);
      expect(result.totalAmount).toBe(100);
      expect(result.warnings).toEqual([]);
    });
  });

  describe('warnings', () => {
    it('raises nothing for a consistent invoice', () => {
      expect(businessPartnerPortalDerivePurchaseInvoiceReview(baseInput()).warnings).toEqual([]);
    });

    it('TAX_AMOUNT_MISMATCH on a manual amount beyond rowAmountTolerance, pointing at the row key', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 133 },
          manualAmounts: [{ key: 'vat-21', amount: 33 }],
        }),
      );

      expect(codes(result)).toEqual([EventType.TAX_AMOUNT_MISMATCH]);
      expect(result.warnings[0]).toMatchObject({ rowKind: 'TAX_BREAKDOWN', rowId: 'vat-21' });
      expect(result.warnings[0].detail).toMatchObject({ expectedAmount: 21, readAmount: 33 });
    });

    it('accepts a manual amount whose difference equals rowAmountTolerance', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 121.02 },
          manualAmounts: [{ key: 'vat-21', amount: 21.02 }],
        }),
      );

      expect(result.warnings).toEqual([]);
    });

    it('does not apply the row-amount rule to a pass-through row (rate 0, amount = base)', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, readTotalAmount: 20 },
          positions: [{ id: 'pos-2', ...amounts(20), taxes: [{ id: 'b', taxId: 'suplido' }] }],
        }),
      );

      expect(result.warnings).toEqual([]);
    });

    it('TOTAL_AMOUNT_MISMATCH beyond totalAmountTolerance with expected and read totals', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 130 },
        }),
      );

      expect(codes(result)).toEqual([EventType.TOTAL_AMOUNT_MISMATCH]);
      expect(result.warnings[0]).toMatchObject({ rowKind: null, rowId: null });
      expect(result.warnings[0].detail).toMatchObject({ expectedAmount: 121, readAmount: 130 });
    });

    it('accepts a total whose difference equals totalAmountTolerance', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 121.1 },
        }),
      );

      expect(result.warnings).toEqual([]);
    });

    it('raises no tax warning at all without a supplier: the control does not run', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          supplier: null,
          catalog: [],
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 999 },
          positions: [{ id: 'pos-1', ...amounts(100), taxes: [{ id: 'ptx-1', taxId: null }] }],
          stored: {
            positionTaxes: [{ id: 'ptx-1', taxId: null, percentage: 7, label: null }],
            breakdowns: [],
          },
        }),
      );

      expect(result.warnings).toEqual([]);
    });

    it('raises no tax warning without a legal entity: the control does not run, as in PROCESSING', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          customerTin: { hasLegalEntity: false, read: null, master: null },
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 999 },
          positions: [{ id: 'pos-1', ...amounts(100), taxes: [{ id: 'ptx-1', taxId: null }] }],
          stored: {
            positionTaxes: [{ id: 'ptx-1', taxId: null, percentage: 7, label: null }],
            breakdowns: [],
          },
        }),
      );

      expect(result.warnings.map(({ code }) => code)).not.toContain(EventType.TAX_UNMATCHED);
      expect(codes(result).filter((code) => String(code).startsWith('TAX_'))).toEqual([]);
    });

    it('derives the percentage and the amount of a catalog tax without a legal entity', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ customerTin: { hasLegalEntity: false, read: null, master: null } }),
      );

      expect(result.positions[0].taxes[0]).toMatchObject({ percentage: 21, amount: 21 });
      expect(result.taxBreakdowns[0]).toMatchObject({
        taxId: 'vat-21',
        percentage: 21,
        amount: 21,
      });
    });

    it('TAX_UNMATCHED for a read tax whose percentage matches no catalog entry', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 107 },
          positions: [{ id: 'pos-1', ...amounts(100), taxes: [{ id: 'ptx-1', taxId: null }] }],
          stored: {
            positionTaxes: [{ id: 'ptx-1', taxId: null, percentage: 7, label: null }],
            breakdowns: [],
          },
        }),
      );

      expect(codes(result)).toContain(EventType.TAX_UNMATCHED);
      expect(result.warnings.find((w) => w.rowKind === 'POSITION_TAX')).toMatchObject({
        code: EventType.TAX_UNMATCHED,
        rowId: 'ptx-1',
      });
      expect(result.totalAmount).toBe(107);
    });
  });

  describe('supplier tin verdict', () => {
    it('MATCH when the read and master tins share a key (country prefix tolerated), no warning', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ supplierTin: { read: 'B-12345678', master: 'ES B12345678' } }),
      );

      expect(result.supplierTin).toEqual({
        verdict: 'MATCH',
        readTin: 'B-12345678',
        masterTin: 'ES B12345678',
      });
      expect(codes(result)).not.toContain(EventType.SUPPLIER_TIN_MISMATCH);
    });

    it('MISMATCH when they share no key, with a SUPPLIER_TIN_MISMATCH warning carrying both tins', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ supplierTin: { read: 'B12345678', master: 'A87654321' } }),
      );

      expect(result.supplierTin.verdict).toBe('MISMATCH');
      expect(result.warnings).toContainEqual({
        code: EventType.SUPPLIER_TIN_MISMATCH,
        rowKind: null,
        rowId: null,
        detail: { readTin: 'B12345678', supplierTin: 'A87654321' },
      });
    });

    it.each([
      ['nothing was read', { read: null, master: 'B12345678' }],
      ['the read value has no usable character', { read: ' - ', master: 'B12345678' }],
      ['no supplier is selected', { read: 'B12345678', master: null }],
      ['the master has no tin', { read: 'B12345678', master: '' }],
    ])('NO_VERDICT and no warning when %s', (_label, supplierTin) => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(baseInput({ supplierTin }));

      expect(result.supplierTin.verdict).toBe('NO_VERDICT');
      expect(codes(result)).not.toContain(EventType.SUPPLIER_TIN_MISMATCH);
    });
  });

  describe('customer tin without legal entity', () => {
    it('WITHOUT_LEGAL_ENTITY with the read tin and a CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY warning while the invoice has none', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ customerTin: { hasLegalEntity: false, read: 'A11111111', master: null } }),
      );

      expect(result.legalEntityTin).toEqual({
        verdict: 'WITHOUT_LEGAL_ENTITY',
        readTin: 'A11111111',
        masterTin: null,
      });
      expect(result.warnings).toContainEqual({
        code: EventType.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY,
        rowKind: null,
        rowId: null,
        detail: { readTin: 'A11111111' },
      });
    });

    it('still reports it when nothing was read', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ customerTin: { hasLegalEntity: false, read: null, master: null } }),
      );

      expect(result.legalEntityTin).toEqual({
        verdict: 'WITHOUT_LEGAL_ENTITY',
        readTin: null,
        masterTin: null,
      });
    });

    it('MATCH with both tins and no warning when the read tin equals the legal entity master tin', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          customerTin: { hasLegalEntity: true, read: 'A-11111111', master: 'ES A11111111' },
        }),
      );

      expect(result.legalEntityTin).toEqual({
        verdict: 'MATCH',
        readTin: 'A-11111111',
        masterTin: 'ES A11111111',
      });
      expect(codes(result)).not.toContain(EventType.LEGAL_ENTITY_TIN_MISMATCH);
    });

    it('MISMATCH with both tins and a LEGAL_ENTITY_TIN_MISMATCH warning when they differ', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          customerTin: { hasLegalEntity: true, read: 'A11111111', master: 'B22222222' },
        }),
      );

      expect(result.legalEntityTin).toEqual({
        verdict: 'MISMATCH',
        readTin: 'A11111111',
        masterTin: 'B22222222',
      });
      expect(result.warnings).toContainEqual({
        code: EventType.LEGAL_ENTITY_TIN_MISMATCH,
        rowKind: null,
        rowId: null,
        detail: { readTin: 'A11111111', legalEntityTin: 'B22222222' },
      });
    });

    it.each([
      ['no tin was read', { hasLegalEntity: true, read: null, master: 'B22222222' }],
      [
        'the legal entity master has no tin',
        { hasLegalEntity: true, read: 'A11111111', master: null },
      ],
    ])('NO_VERDICT and no warning when %s', (_label, customerTin) => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(baseInput({ customerTin }));

      expect(result.legalEntityTin.verdict).toBe('NO_VERDICT');
      expect(codes(result)).not.toContain(EventType.LEGAL_ENTITY_TIN_MISMATCH);
    });
  });

  describe('read breakdown rows without a derived row', () => {
    const read = (
      overrides: Partial<{
        taxId: string | null;
        label: string | null;
        percentage: number | null;
        base: number | null;
        amount: number | null;
      }> = {},
    ) => ({ taxId: null, label: null, percentage: null, base: null, amount: null, ...overrides });

    /** The NOVOTEL case: lines without taxes and one read row with only an amount. */
    const noTaxLines = (readBreakdowns: ReturnType<typeof read>[], rowAmountTolerance = 0.02) =>
      baseInput({
        header: { hasManualTaxAmounts: false, fiscalPositionId: null, readTotalAmount: 100 },
        positions: [{ id: 'pos-1', ...amounts(100), taxes: [] }],
        readBreakdowns,
        legalEntity: {
          sendWithUnmatchedTaxes: false,
          sendWithAmbiguousTaxes: false,
          rowAmountTolerance,
          totalAmountTolerance: 0.1,
        },
      });

    it('lists a read row no derived row explains, with a non-blocking invoice-level warning', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        noTaxLines([read({ amount: 23.73 })]),
      );

      expect(result.taxBreakdowns).toEqual([]);
      expect(result.unassignedReadTaxBreakdowns).toEqual([
        { label: null, percentage: null, base: null, amount: 23.73 },
      ]);
      expect(result.warnings).toContainEqual({
        code: EventType.UNASSIGNED_READ_TAX_BREAKDOWN,
        rowKind: null,
        rowId: null,
        detail: { count: 1 },
      });
      // Never counted: the listed amount is in no total.
      expect(result.taxAmount).toBe(0);
      expect(result.totalAmount).toBe(100);
    });

    it('keeps label, percentage and base of the read row', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        noTaxLines([read({ label: 'IVA', percentage: 7, base: 339, amount: 23.73 })]),
      );

      expect(result.unassignedReadTaxBreakdowns).toEqual([
        { label: 'IVA', percentage: 7, base: 339, amount: 23.73 },
      ]);
    });

    it('does not list a row explained by a derived row with the same catalog taxId', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ readBreakdowns: [read({ taxId: 'vat-21', percentage: 4, amount: 5 })] }),
      );

      expect(result.unassignedReadTaxBreakdowns).toEqual([]);
      expect(codes(result)).not.toContain(EventType.UNASSIGNED_READ_TAX_BREAKDOWN);
    });

    it('does not list a row explained by a derived row with the same percentage, rounded as the derivation does', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ readBreakdowns: [read({ percentage: 21.004, amount: 99 })] }),
      );

      expect(result.unassignedReadTaxBreakdowns).toEqual([]);
    });

    it('lists a row whose percentage no derived row has', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ readBreakdowns: [read({ percentage: 10, amount: 10 })] }),
      );

      expect(result.unassignedReadTaxBreakdowns).toHaveLength(1);
    });

    it('explains a row with no percentage by a derived amount equal to it within the tolerance', () => {
      const input = baseInput({ readBreakdowns: [read({ amount: 21.02 })] });
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(input);

      // The derived 21 % row is 21.00: the difference is the tolerance, which is accepted.
      expect(result.unassignedReadTaxBreakdowns).toEqual([]);
    });

    it('lists a row with no percentage whose amount is beyond the tolerance of every derived row', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ readBreakdowns: [read({ amount: 21.03 })] }),
      );

      expect(result.unassignedReadTaxBreakdowns).toHaveLength(1);
    });

    it('does not explain a row that has a percentage by an equal amount', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ readBreakdowns: [read({ percentage: 10, amount: 21 })] }),
      );

      expect(result.unassignedReadTaxBreakdowns).toHaveLength(1);
    });

    it('lets each derived row explain at most one read row', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          readBreakdowns: [
            read({ percentage: 21, amount: 21 }),
            read({ percentage: 21, amount: 7 }),
          ],
        }),
      );

      expect(result.unassignedReadTaxBreakdowns).toEqual([
        { label: null, percentage: 21, base: null, amount: 7 },
      ]);
      expect(result.warnings).toContainEqual(
        expect.objectContaining({
          code: EventType.UNASSIGNED_READ_TAX_BREAKDOWN,
          detail: { count: 1 },
        }),
      );
    });

    it('a taxId match is not stolen by a percentage match of an earlier read row', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          readBreakdowns: [
            read({ percentage: 21, amount: 1 }),
            read({ taxId: 'vat-21', percentage: 4, amount: 2 }),
          ],
        }),
      );

      // vat-21 explains the taxId row; the percentage-only row is left over.
      expect(result.unassignedReadTaxBreakdowns).toEqual([
        { label: null, percentage: 21, base: null, amount: 1 },
      ]);
    });
  });

  describe('the doubt', () => {
    const doubt = (
      overrides: Partial<
        Parameters<typeof businessPartnerPortalDerivePurchaseInvoiceReview>[0]['doubt']
      > = {},
    ) => ({ reasons: [], review: null, ...overrides });

    it('raises one DOUBT_REASON per reason, with its figures and no row', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          doubt: doubt({
            reasons: [
              { code: 'MODEL_NEEDS_REVIEW', reviewReason: 'Totals do not add up' },
              { code: 'KEY_FIELD_MISSING', field: 'invoiceDate' },
              { code: 'TOTALS_MISMATCH', taxBase: 199.87, taxAmount: 35.67, total: 235.54 },
              {
                code: 'OPERATION_INVALID',
                cause: 'OPERATION_FALSE',
                field: 'subtotal',
                operands: [290, 29],
                operator: 'subtract',
                result: 300,
                value: 261,
              },
              { code: 'NOT_RECONCILED', humanReviewReason: null },
            ],
          }),
        }),
      );

      expect(result.warnings).toEqual([
        {
          code: EventType.DOUBT_REASON,
          rowKind: null,
          rowId: null,
          detail: { reason: 'MODEL_NEEDS_REVIEW', reviewReason: 'Totals do not add up' },
        },
        {
          code: EventType.DOUBT_REASON,
          rowKind: null,
          rowId: null,
          detail: { reason: 'KEY_FIELD_MISSING', field: 'invoiceDate' },
        },
        {
          code: EventType.DOUBT_REASON,
          rowKind: null,
          rowId: null,
          detail: { reason: 'TOTALS_MISMATCH', taxBase: 199.87, taxAmount: 35.67, total: 235.54 },
        },
        {
          code: EventType.DOUBT_REASON,
          rowKind: null,
          rowId: null,
          detail: {
            reason: 'OPERATION_INVALID',
            cause: 'OPERATION_FALSE',
            field: 'subtotal',
            operands: ['290', '29'],
            operator: 'subtract',
            result: 300,
            value: 261,
          },
        },
        {
          code: EventType.DOUBT_REASON,
          rowKind: null,
          rowId: null,
          detail: { reason: 'NOT_RECONCILED', humanReviewReason: null },
        },
      ]);
    });

    it('keeps the code of the reason as `reason` even when a figure carries that name', () => {
      // A stored reason with a `reason` figure must never overwrite the code the screen reads. An
      // out-of-range index leaves the unanswered reason as its own notice.
      const colliding = {
        code: 'REASON_UNANSWERED',
        reasonIndex: 7,
        askedReason: 'TOTALS_MISMATCH',
        explanation: 'The document does not settle it',
        reason: 'TOTALS_MISMATCH',
      } as never;
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ doubt: doubt({ reasons: [colliding] }) }),
      );

      expect(result.warnings[0]?.detail).toMatchObject({
        reason: 'REASON_UNANSWERED',
        askedReason: 'TOTALS_MISMATCH',
      });
    });

    describe('REASON_UNANSWERED', () => {
      const unanswered = (reasonIndex: number) =>
        ({
          code: 'REASON_UNANSWERED',
          reasonIndex,
          askedReason: 'KEY_FIELD_MISSING',
          explanation: 'Not settled',
        }) as const;

      it('marks the reason it points at as unanswered and raises no notice of its own', () => {
        const result = businessPartnerPortalDerivePurchaseInvoiceReview(
          baseInput({
            doubt: doubt({
              reasons: [
                { code: 'KEY_FIELD_MISSING', field: 'invoiceDate' },
                { code: 'NOT_RECONCILED', humanReviewReason: null },
                unanswered(0),
              ],
            }),
          }),
        );

        expect(result.warnings).toEqual([
          {
            code: EventType.DOUBT_REASON,
            rowKind: null,
            rowId: null,
            detail: { reason: 'KEY_FIELD_MISSING', field: 'invoiceDate', unanswered: true },
          },
          {
            code: EventType.DOUBT_REASON,
            rowKind: null,
            rowId: null,
            detail: { reason: 'NOT_RECONCILED', humanReviewReason: null },
          },
        ]);
      });

      it('keeps its own notice when its index points at no reason', () => {
        const result = businessPartnerPortalDerivePurchaseInvoiceReview(
          baseInput({
            doubt: doubt({
              reasons: [{ code: 'KEY_FIELD_MISSING', field: 'invoiceDate' }, unanswered(5)],
            }),
          }),
        );

        expect(result.warnings.map(({ detail }) => detail.reason)).toEqual([
          'KEY_FIELD_MISSING',
          'REASON_UNANSWERED',
        ]);
        expect(result.warnings[0]?.detail).not.toHaveProperty('unanswered');
      });
    });

    describe('DOUBT_ACTION', () => {
      const review = (actions: Array<Partial<BusinessPartnerPortalDoubtReviewAction>>) => ({
        reconciled: true,
        humanReviewReason: null,
        reasonAnswers: [],
        lineTaxCorrections: [],
        removedTaxBreakdowns: [],
        actions: actions.map((action): BusinessPartnerPortalDoubtReviewAction => ({
          field: 'subtotal',
          kind: 'correct',
          from: '300',
          to: '261',
          evidence: ['Total 290.00'],
          explanation: 'Commission deducted',
          operation: { operands: [290, 29], operator: 'subtract', result: 261 },
          ...action,
        })),
      });
      const derive = (actions: Array<Partial<BusinessPartnerPortalDoubtReviewAction>>) =>
        businessPartnerPortalDerivePurchaseInvoiceReview(
          baseInput({ doubt: doubt({ review: review(actions) }) }),
        );

      it('raises one notice per changed value, with exactly the field, kind and both values', () => {
        expect(derive([{}]).warnings).toEqual([
          {
            code: EventType.DOUBT_ACTION,
            rowKind: null,
            rowId: null,
            detail: { field: 'subtotal', kind: 'correct', from: '300', to: '261' },
          },
        ]);
      });

      it('raises none for a confirm, even when its values differ', () => {
        expect(derive([{ kind: 'confirm', from: '85.01', to: '85.02' }]).warnings).toEqual([]);
      });

      it('raises none when the values are equal once trimmed, null and null included', () => {
        expect(
          derive([
            { kind: 'correct', from: '85.01', to: ' 85.01 ' },
            { kind: 'correct', from: null, to: null },
          ]).warnings,
        ).toEqual([]);
      });

      it('raises none for an action whose field a reason already rejected, and still one for another field', () => {
        const result = businessPartnerPortalDerivePurchaseInvoiceReview(
          baseInput({
            doubt: doubt({
              reasons: [
                {
                  code: 'OPERATION_INVALID',
                  cause: 'OPERATION_FALSE',
                  field: 'subtotal',
                  operands: [290, 29],
                  operator: 'subtract',
                  result: 300,
                  value: 261,
                },
              ],
              review: review([{}, { field: 'invoiceDate', kind: 'correct', from: 'a', to: 'b' }]),
            }),
          }),
        );

        expect(
          result.warnings
            .filter(({ code }) => code === EventType.DOUBT_ACTION)
            .map(({ detail }) => detail.field),
        ).toEqual(['invoiceDate']);
      });

      it('shows discard and reclassify actions that change the value', () => {
        expect(
          derive([
            { kind: 'discard', from: '12', to: null },
            { kind: 'reclassify', field: 'invoiceDate', from: 'a', to: 'b' },
          ]).warnings.map(({ detail }) => detail.kind),
        ).toEqual(['discard', 'reclassify']);
      });
    });

    it('raises none for an invoice without doubt, and never the old DOUBTFUL_FIELD', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(baseInput());

      expect(codes(result)).not.toContain(EventType.DOUBT_REASON);
      expect(codes(result)).not.toContain(EventType.DOUBT_ACTION);
      expect(Object.keys(EventType)).not.toContain('DOUBTFUL_FIELD');
    });

    it('leaves the totals as the lines and the breakdown give them (BR-BPP-PURCHASE-INVOICE-HEADER-018)', () => {
      const withDoubt = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          doubt: doubt({ reasons: [{ code: 'KEY_FIELD_MISSING', field: 'invoiceDate' }] }),
        }),
      );
      const without = businessPartnerPortalDerivePurchaseInvoiceReview(baseInput());

      expect({ s: withDoubt.subtotal, t: withDoubt.taxAmount, a: withDoubt.totalAmount }).toEqual({
        s: without.subtotal,
        t: without.taxAmount,
        a: without.totalAmount,
      });
    });
  });
});
