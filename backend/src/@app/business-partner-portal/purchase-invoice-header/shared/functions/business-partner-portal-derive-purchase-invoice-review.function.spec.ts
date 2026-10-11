import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum as EventType } from '@api/graphql.js';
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

/** One line of 100 with VAT 21 % and a read total of 121: consistent, so each test breaks one thing. */
const baseInput = (
  overrides: Partial<BusinessPartnerPortalDerivePurchaseInvoiceReviewInput> = {},
): BusinessPartnerPortalDerivePurchaseInvoiceReviewInput => ({
  header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 121 },
  positions: [{ id: 'pos-1', positionTotal: 100, taxes: [{ id: 'ptx-1', taxId: 'vat-21' }] }],
  manualAmounts: [],
  stored: { positionTaxes: [], breakdowns: [] },
  legalEntity: {
    administrativeAreaLevel1Id: null,
    sendWithUnmatchedTaxes: false,
    rowAmountTolerance: 0.02,
    totalAmountTolerance: 0.1,
  },
  catalog: [VAT_21, VAT_10, IRPF_15, PASS_THROUGH],
  supplierTin: { read: null, master: null },
  customerTin: { hasLegalEntity: true, read: null },
  ...overrides,
});

const codes = (result: { warnings: { code: EventType }[] }) =>
  result.warnings.map((warning) => warning.code);

describe('businessPartnerPortalDerivePurchaseInvoiceReview', () => {
  describe('line taxes', () => {
    it('derives the amount as line amount x percentage rounded to cents', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          positions: [
            { id: 'pos-1', positionTotal: 33.33, taxes: [{ id: 'ptx-1', taxId: 'vat-21' }] },
          ],
        }),
      );

      // 33.33 x 21 / 100 = 6.9993
      expect(result.positions[0].taxes).toEqual([
        { id: 'ptx-1', taxId: 'vat-21', label: null, percentage: 21, amount: 7 },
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
          positions: [{ id: 'pos-1', positionTotal: 200, taxes: [{ id: 'ptx-1', taxId: null }] }],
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
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 181.5 },
          positions: [
            { id: 'pos-1', positionTotal: 100, taxes: [{ id: 'a', taxId: 'vat-21' }] },
            { id: 'pos-2', positionTotal: 50, taxes: [{ id: 'b', taxId: 'vat-21' }] },
            { id: 'pos-3', positionTotal: 10, taxes: [{ id: 'c', taxId: 'vat-10' }] },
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
          positions: [{ id: 'pos-1', positionTotal: 100, taxes: [{ id: 'ptx-1', taxId: null }] }],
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
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, totalAmount: 121.01 },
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
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, totalAmount: 121.01 },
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
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, totalAmount: 121 },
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
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, totalAmount: 107.5 },
          positions: [{ id: 'pos-1', positionTotal: 100, taxes: [{ id: 'ptx-1', taxId: null }] }],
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
    it('subtotal is the sum of the lines and the read total is never touched', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 130 },
          positions: [
            { id: 'pos-1', positionTotal: 60, taxes: [{ id: 'a', taxId: 'vat-21' }] },
            { id: 'pos-2', positionTotal: 40, taxes: [{ id: 'b', taxId: 'vat-21' }] },
          ],
        }),
      );

      expect(result.subtotal).toBe(100);
      expect(result.taxAmount).toBe(21);
      expect(result.expectedTotalAmount).toBe(121);
      expect(result.totalAmount).toBe(130);
    });

    it('leaves a pass-through line out of the subtotal and adds its amount (= base) to the total', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 141 },
          positions: [
            { id: 'pos-1', positionTotal: 100, taxes: [{ id: 'a', taxId: 'vat-21' }] },
            { id: 'pos-2', positionTotal: 20, taxes: [{ id: 'b', taxId: 'suplido' }] },
          ],
        }),
      );

      expect(result.subtotal).toBe(100);
      expect(result.taxBreakdowns).toEqual([
        { key: 'vat-21', taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21 },
        { key: 'suplido', taxId: 'suplido', label: null, percentage: 0, base: 20, amount: 20 },
      ]);
      expect(result.taxAmount).toBe(41);
      expect(result.expectedTotalAmount).toBe(141);
      expect(result.warnings).toEqual([]);
    });

    it('a pass-through row keeps amount = base in manual mode whatever the payload says', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, totalAmount: 141 },
          positions: [
            { id: 'pos-1', positionTotal: 100, taxes: [{ id: 'a', taxId: 'vat-21' }] },
            { id: 'pos-2', positionTotal: 20, taxes: [{ id: 'b', taxId: 'suplido' }] },
          ],
          manualAmounts: [{ key: 'suplido', amount: 5 }],
        }),
      );

      expect(result.taxBreakdowns.find((row) => row.key === 'suplido')?.amount).toBe(20);
    });

    it('subtracts a withholding from the signed tax amount', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 106 },
          positions: [
            {
              id: 'pos-1',
              positionTotal: 100,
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
      expect(result.expectedTotalAmount).toBe(106);
      expect(result.warnings).toEqual([]);
    });

    it('an invoice without taxes expects subtotal as total', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 100 },
          positions: [{ id: 'pos-1', positionTotal: 100, taxes: [] }],
        }),
      );

      expect(result.taxBreakdowns).toEqual([]);
      expect(result.taxAmount).toBe(0);
      expect(result.expectedTotalAmount).toBe(100);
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
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, totalAmount: 133 },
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
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, totalAmount: 121.02 },
          manualAmounts: [{ key: 'vat-21', amount: 21.02 }],
        }),
      );

      expect(result.warnings).toEqual([]);
    });

    it('does not apply the row-amount rule to a pass-through row (rate 0, amount = base)', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: true, fiscalPositionId: null, totalAmount: 20 },
          positions: [{ id: 'pos-2', positionTotal: 20, taxes: [{ id: 'b', taxId: 'suplido' }] }],
        }),
      );

      expect(result.warnings).toEqual([]);
    });

    it('TOTAL_AMOUNT_MISMATCH beyond totalAmountTolerance with expected and read totals', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 130 },
        }),
      );

      expect(codes(result)).toEqual([EventType.TOTAL_AMOUNT_MISMATCH]);
      expect(result.warnings[0]).toMatchObject({ rowKind: null, rowId: null });
      expect(result.warnings[0].detail).toMatchObject({ expectedAmount: 121, readAmount: 130 });
    });

    it('accepts a total whose difference equals totalAmountTolerance', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 121.1 },
        }),
      );

      expect(result.warnings).toEqual([]);
    });

    it('TAX_UNMATCHED for a read tax whose percentage matches no catalog entry', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({
          header: { hasManualTaxAmounts: false, fiscalPositionId: null, totalAmount: 107 },
          positions: [{ id: 'pos-1', positionTotal: 100, taxes: [{ id: 'ptx-1', taxId: null }] }],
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
      expect(result.expectedTotalAmount).toBe(107);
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
        baseInput({ customerTin: { hasLegalEntity: false, read: 'A11111111' } }),
      );

      expect(result.legalEntityTin).toEqual({
        verdict: 'WITHOUT_LEGAL_ENTITY',
        readTin: 'A11111111',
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
        baseInput({ customerTin: { hasLegalEntity: false, read: null } }),
      );

      expect(result.legalEntityTin).toEqual({ verdict: 'WITHOUT_LEGAL_ENTITY', readTin: null });
    });

    it('NO_VERDICT and no warning when the invoice has a legal entity (no mismatch rule)', () => {
      const result = businessPartnerPortalDerivePurchaseInvoiceReview(
        baseInput({ customerTin: { hasLegalEntity: true, read: 'A11111111' } }),
      );

      expect(result.legalEntityTin).toEqual({ verdict: 'NO_VERDICT', readTin: null });
      expect(codes(result)).not.toContain(EventType.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY);
    });
  });
});
