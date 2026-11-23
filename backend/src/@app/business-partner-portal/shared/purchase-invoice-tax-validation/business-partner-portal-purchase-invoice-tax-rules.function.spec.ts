import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum as EventType } from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import {
  businessPartnerPortalValidatePurchaseInvoiceTaxes,
  type BusinessPartnerPortalPurchaseInvoiceTaxRulesInput,
} from './business-partner-portal-purchase-invoice-tax-rules.function.js';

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
const WITHHOLDING_15 = tax({ id: 'irpf-15', percentage: 15, category: 'WITHHOLDING' });
const PASS_THROUGH_0 = tax({ id: 'suplido', percentage: 0, category: 'PASS_THROUGH' });

/** A 100 EUR invoice with 21 % VAT: consistent on every rule, so each test breaks one thing. */
const baseInput = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceTaxRulesInput> = {},
): BusinessPartnerPortalPurchaseInvoiceTaxRulesInput => ({
  header: { subtotal: 100, totalAmount: 121, fiscalPositionId: null, taxAmount: 0 },
  positions: [{ id: 'pos-1', positionTotal: 100, taxes: [] }],
  breakdowns: [{ id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null }],
  supplier: { administrativeAreaLevel1Id: null },
  legalEntity: {
    sendWithUnmatchedTaxes: false,
    sendWithAmbiguousTaxes: false,
    rowAmountTolerance: 0.02,
    totalAmountTolerance: 0.1,
  },
  catalog: [VAT_21],
  ...overrides,
});

const eventTypes = (result: { traces: { eventType: EventType }[] }) =>
  result.traces.map((trace) => trace.eventType);

describe('businessPartnerPortalValidatePurchaseInvoiceTaxes', () => {
  describe('rule 1: candidates', () => {
    it('matches a national 21 % to its only candidate and raises nothing', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(baseInput());

      expect(result.matches).toEqual([
        { rowKind: 'TAX_BREAKDOWN', rowId: 'brk-21', taxId: 'vat-21' },
      ]);
      expect(result.traces).toEqual([]);
      expect(result.requiresReview).toBe(false);
    });

    it('matches the tax of a position tax row too', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          positions: [
            {
              id: 'pos-1',
              positionTotal: 100,
              taxes: [{ id: 'ptx-1', percentage: 21, amount: null, taxId: null }],
            },
          ],
          breakdowns: [],
          header: { subtotal: 100, totalAmount: 100, fiscalPositionId: null, taxAmount: 0 },
        }),
      );

      expect(result.matches).toEqual([
        { rowKind: 'POSITION_TAX', rowId: 'ptx-1', taxId: 'vat-21' },
      ]);
    });

    it('rounds the read percentage to two decimals before comparing with the catalog', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          breakdowns: [{ id: 'brk-21', percentage: 21.004, base: 100, amount: 21, taxId: null }],
        }),
      );

      expect(result.matches[0].taxId).toBe('vat-21');
    });

    it('ignores a catalog tax with another percentage', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({ catalog: [tax({ id: 'vat-10', percentage: 10 })] }),
      );

      expect(result.matches[0].taxId).toBeNull();
      expect(eventTypes(result)).toContain(EventType.TAX_UNMATCHED);
    });

    it('sends to review a 0 % with two candidates and lists their codes, whatever the unmatched flag says', () => {
      const exempt = tax({ id: 'exempt', percentage: 0, category: 'EXEMPT_VAT', code: 'E0' });
      const zeroRated = tax({ id: 'zero', percentage: 0, code: 'Z0' });

      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 100, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-0', percentage: 0, base: 100, amount: 0, taxId: null }],
          catalog: [exempt, zeroRated],
          legalEntity: { ...baseInput().legalEntity, sendWithUnmatchedTaxes: true },
        }),
      );

      expect(result.matches).toEqual([{ rowKind: 'TAX_BREAKDOWN', rowId: 'brk-0', taxId: null }]);
      expect(result.traces).toEqual([
        {
          eventType: EventType.TAX_AMBIGUOUS,
          detail: {
            rowKind: 'TAX_BREAKDOWN',
            rowId: 'brk-0',
            percentage: 0,
            candidateCodes: ['E0', 'Z0'],
            sent: false,
          },
        },
      ]);
      expect(result.requiresReview).toBe(true);
    });

    it('breaks the tie with the fiscal position of the header', () => {
      const exempt = tax({
        id: 'exempt',
        percentage: 0,
        code: 'E0',
        fiscalPositionIds: ['position-intra'],
      });
      const zeroRated = tax({ id: 'zero', percentage: 0, code: 'Z0', fiscalPositionIds: [] });

      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: {
            subtotal: 100,
            totalAmount: 100,
            fiscalPositionId: 'position-intra',
            taxAmount: 0,
          },
          breakdowns: [{ id: 'brk-0', percentage: 0, base: 100, amount: 0, taxId: null }],
          catalog: [exempt, zeroRated],
        }),
      );

      expect(result.matches[0].taxId).toBe('exempt');
      expect(result.requiresReview).toBe(false);
    });

    it('does not filter by position when the header has none', () => {
      const linked = tax({ id: 'linked', fiscalPositionIds: ['position-a'] });

      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({ catalog: [linked] }),
      );

      expect(result.matches[0].taxId).toBe('linked');
    });

    it('leaves a tax unmatched when the fiscal position excludes every candidate', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: {
            subtotal: 100,
            totalAmount: 121,
            fiscalPositionId: 'position-other',
            taxAmount: 0,
          },
          catalog: [tax({ id: 'linked', fiscalPositionIds: ['position-a'] })],
        }),
      );

      expect(result.matches[0].taxId).toBeNull();
    });

    describe('unmatched tax (no candidate)', () => {
      const unmatchedInput = (sendWithUnmatchedTaxes: boolean) =>
        baseInput({
          header: { subtotal: 100, totalAmount: 107, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-7', percentage: 7, base: 100, amount: 7, taxId: null }],
          legalEntity: { ...baseInput().legalEntity, sendWithUnmatchedTaxes },
        });

      it('goes to review with TAX_UNMATCHED when the legal entity does not send unmatched taxes', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(unmatchedInput(false));

        expect(result.matches).toEqual([{ rowKind: 'TAX_BREAKDOWN', rowId: 'brk-7', taxId: null }]);
        expect(result.traces).toEqual([
          {
            eventType: EventType.TAX_UNMATCHED,
            detail: { rowKind: 'TAX_BREAKDOWN', rowId: 'brk-7', percentage: 7, sent: false },
          },
        ]);
        expect(result.requiresReview).toBe(true);
      });

      it('goes on, with a trace row saying it was sent, when the legal entity sends unmatched taxes', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(unmatchedInput(true));

        expect(result.matches[0].taxId).toBeNull();
        expect(result.traces).toEqual([
          {
            eventType: EventType.TAX_UNMATCHED,
            detail: { rowKind: 'TAX_BREAKDOWN', rowId: 'brk-7', percentage: 7, sent: true },
          },
        ]);
        expect(result.requiresReview).toBe(false);
      });

      it('treats a row without percentage as unmatched', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 100, totalAmount: 121, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: [{ id: 'brk-x', percentage: null, base: 100, amount: 21, taxId: null }],
          }),
        );

        expect(result.matches[0].taxId).toBeNull();
        expect(result.traces).toEqual([
          {
            eventType: EventType.TAX_UNMATCHED,
            detail: { rowKind: 'TAX_BREAKDOWN', rowId: 'brk-x', percentage: null, sent: false },
          },
        ]);
      });
    });

    describe('ambiguous tax (two or more candidates)', () => {
      const exempt = tax({ id: 'exempt', percentage: 0, category: 'EXEMPT_VAT', code: 'E0' });
      const zeroRated = tax({ id: 'zero', percentage: 0, code: 'Z0' });
      const ambiguousInput = (
        flags: { sendWithUnmatchedTaxes?: boolean; sendWithAmbiguousTaxes?: boolean },
        overrides: Partial<BusinessPartnerPortalPurchaseInvoiceTaxRulesInput> = {},
      ) =>
        baseInput({
          header: { subtotal: 100, totalAmount: 100, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-0', percentage: 0, base: 100, amount: 0, taxId: null }],
          catalog: [exempt, zeroRated],
          legalEntity: { ...baseInput().legalEntity, ...flags },
          ...overrides,
        });
      const ambiguousTrace = (sent: boolean) => ({
        eventType: EventType.TAX_AMBIGUOUS,
        detail: {
          rowKind: 'TAX_BREAKDOWN',
          rowId: 'brk-0',
          percentage: 0,
          candidateCodes: ['E0', 'Z0'],
          sent,
        },
      });

      it('goes to review with sent false when the legal entity does not send ambiguous taxes', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          ambiguousInput({ sendWithAmbiguousTaxes: false }),
        );

        expect(result.traces).toEqual([ambiguousTrace(false)]);
        expect(result.requiresReview).toBe(true);
      });

      it('goes on, with sent true and the candidates, when the legal entity sends ambiguous taxes', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          ambiguousInput({ sendWithAmbiguousTaxes: true }),
        );

        expect(result.matches).toEqual([{ rowKind: 'TAX_BREAKDOWN', rowId: 'brk-0', taxId: null }]);
        expect(result.traces).toEqual([ambiguousTrace(true)]);
        expect(result.requiresReview).toBe(false);
      });

      it('is not covered by the unmatched flag: ambiguous still goes to review', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          ambiguousInput({ sendWithUnmatchedTaxes: true, sendWithAmbiguousTaxes: false }),
        );

        expect(result.traces).toEqual([ambiguousTrace(false)]);
        expect(result.requiresReview).toBe(true);
      });

      it('does not cover an unmatched row: the ambiguous flag leaves it in review', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 100, totalAmount: 107, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: [{ id: 'brk-7', percentage: 7, base: 100, amount: 7, taxId: null }],
            legalEntity: {
              ...baseInput().legalEntity,
              sendWithUnmatchedTaxes: false,
              sendWithAmbiguousTaxes: true,
            },
          }),
        );

        expect(result.traces).toEqual([
          {
            eventType: EventType.TAX_UNMATCHED,
            detail: { rowKind: 'TAX_BREAKDOWN', rowId: 'brk-7', percentage: 7, sent: false },
          },
        ]);
        expect(result.requiresReview).toBe(true);
      });

      it('still raises TAX_AMOUNT_MISMATCH on an ambiguous row sent anyway', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          ambiguousInput(
            { sendWithUnmatchedTaxes: true, sendWithAmbiguousTaxes: true },
            {
              header: { subtotal: 100, totalAmount: 121, fiscalPositionId: null, taxAmount: 0 },
              breakdowns: [{ id: 'brk-0', percentage: 0, base: 100, amount: 21, taxId: null }],
            },
          ),
        );

        expect(eventTypes(result)).toEqual([
          EventType.TAX_AMBIGUOUS,
          EventType.TAX_AMOUNT_MISMATCH,
        ]);
        expect(result.requiresReview).toBe(true);
      });

      it('still raises TOTAL_AMOUNT_MISMATCH with both flags on', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          ambiguousInput(
            { sendWithUnmatchedTaxes: true, sendWithAmbiguousTaxes: true },
            { header: { subtotal: 100, totalAmount: 150, fiscalPositionId: null, taxAmount: 0 } },
          ),
        );

        expect(eventTypes(result)).toEqual([
          EventType.TAX_AMBIGUOUS,
          EventType.TOTAL_AMOUNT_MISMATCH,
        ]);
        expect(result.requiresReview).toBe(true);
      });
    });

    describe('territory', () => {
      const national7 = tax({ id: 'national-7', percentage: 7, code: 'N7' });
      const regional7 = tax({
        id: 'regional-7',
        percentage: 7,
        code: 'R7',
        administrativeAreaLevel1Id: 'region-canarias',
      });
      const otherRegion7 = tax({
        id: 'other-region-7',
        percentage: 7,
        code: 'O7',
        administrativeAreaLevel1Id: 'region-ceuta',
      });
      const sevenPercent = {
        header: { subtotal: 100, totalAmount: 107, fiscalPositionId: null, taxAmount: 0 },
        breakdowns: [{ id: 'brk-7', percentage: 7, base: 100, amount: 7, taxId: null }],
      };

      it('prefers the taxes of the supplier region over the national ones, without ambiguity', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            ...sevenPercent,
            catalog: [national7, regional7, otherRegion7],
            supplier: { administrativeAreaLevel1Id: 'region-canarias' },
          }),
        );

        expect(result.matches[0].taxId).toBe('regional-7');
        expect(result.traces).toEqual([]);
      });

      it('falls back to the national taxes when the region has none with that percentage', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            ...sevenPercent,
            catalog: [
              national7,
              tax({
                id: 'regional-3',
                percentage: 3,
                administrativeAreaLevel1Id: 'region-canarias',
              }),
            ],
            supplier: { administrativeAreaLevel1Id: 'region-canarias' },
          }),
        );

        expect(result.matches[0].taxId).toBe('national-7');
      });

      it('never uses a regional tax for a supplier without region', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({ ...sevenPercent, catalog: [regional7, national7] }),
        );

        expect(result.matches[0].taxId).toBe('national-7');
      });

      it('never uses the taxes of another region', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            ...sevenPercent,
            catalog: [otherRegion7],
            supplier: { administrativeAreaLevel1Id: 'region-canarias' },
          }),
        );

        expect(result.matches[0].taxId).toBeNull();
      });

      describe('national withholdings of a regional supplier', () => {
        const canarias = { administrativeAreaLevel1Id: 'region-canarias' };
        const irpf7 = tax({
          id: 'irpf-7',
          percentage: 7,
          code: 'IRPF7',
          category: 'WITHHOLDING',
        });

        it('keeps a national withholding at the same rate as a regional tax: ambiguous with both codes', () => {
          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
            baseInput({
              ...sevenPercent,
              catalog: [regional7, irpf7, national7],
              supplier: canarias,
            }),
          );

          expect(result.matches[0].taxId).toBeNull();
          expect(result.traces).toEqual([
            {
              eventType: EventType.TAX_AMBIGUOUS,
              detail: {
                rowKind: 'TAX_BREAKDOWN',
                rowId: 'brk-7',
                percentage: 7,
                candidateCodes: ['R7', 'IRPF7'],
                sent: false,
              },
            },
          ]);
        });

        it('matches a national withholding when the region has no tax at that rate', () => {
          const irpf15 = tax({
            id: 'irpf-15',
            percentage: 15,
            code: 'IRPF15',
            category: 'WITHHOLDING',
          });

          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
            baseInput({
              header: { subtotal: 100, totalAmount: 85, fiscalPositionId: null, taxAmount: 0 },
              breakdowns: [{ id: 'brk-15', percentage: 15, base: 100, amount: 15, taxId: null }],
              catalog: [irpf15, regional7],
              supplier: canarias,
            }),
          );

          expect(result.matches[0].taxId).toBe('irpf-15');
          expect(result.traces).toEqual([]);
        });

        it('lets the fiscal position pick the withholding out of the combined set', () => {
          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
            baseInput({
              header: {
                subtotal: 100,
                totalAmount: 93,
                fiscalPositionId: 'position-irpf',
                taxAmount: 0,
              },
              breakdowns: [{ id: 'brk-7', percentage: 7, base: 100, amount: 7, taxId: null }],
              catalog: [regional7, { ...irpf7, fiscalPositionIds: ['position-irpf'] }],
              supplier: canarias,
            }),
          );

          expect(result.matches[0].taxId).toBe('irpf-7');
          expect(result.traces).toEqual([]);
        });

        const signedSeven = (amount: number | null, totalAmount: number) =>
          baseInput({
            header: { subtotal: 100, totalAmount, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: [{ id: 'brk-7', percentage: 7, base: 100, amount, taxId: null }],
            catalog: [regional7, irpf7],
            supplier: canarias,
          });

        it('keeps only the withholdings when the read amount has the opposite sign of a positive base', () => {
          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(signedSeven(-7, 93));

          expect(result.matches[0].taxId).toBe('irpf-7');
          expect(result.traces).toEqual([]);
        });

        it('keeps every candidate when the read amount has the same sign as the base: still ambiguous', () => {
          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(signedSeven(7, 107));

          expect(result.matches[0].taxId).toBeNull();
          expect(eventTypes(result)).toEqual([EventType.TAX_AMBIGUOUS]);
          expect(result.traces[0].detail.candidateCodes).toEqual(['R7', 'IRPF7']);
        });

        it('keeps every candidate when the read amount is null', () => {
          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(signedSeven(null, 100));

          expect(eventTypes(result)).toEqual([EventType.TAX_AMBIGUOUS]);
        });

        it('leaves a row unmatched when the amount is opposite to the base and no withholding has that rate', () => {
          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
            baseInput({
              header: { subtotal: 100, totalAmount: 93, fiscalPositionId: null, taxAmount: 0 },
              breakdowns: [{ id: 'brk-7', percentage: 7, base: 100, amount: -7, taxId: null }],
              catalog: [regional7],
              supplier: canarias,
            }),
          );

          expect(result.matches[0].taxId).toBeNull();
          expect(eventTypes(result)).toContain(EventType.TAX_UNMATCHED);
        });

        it('matches the only withholding of a national entity when the amount is opposite to a positive base', () => {
          const irpf15 = tax({
            id: 'irpf-15',
            percentage: 15,
            code: 'IRPF15',
            category: 'WITHHOLDING',
          });
          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
            baseInput({
              header: { subtotal: 100, totalAmount: 85, fiscalPositionId: null, taxAmount: 0 },
              breakdowns: [{ id: 'brk-15', percentage: 15, base: 100, amount: -15, taxId: null }],
              catalog: [irpf15, tax({ id: 'other-15', percentage: 15, code: 'O15' })],
            }),
          );

          expect(result.matches[0].taxId).toBe('irpf-15');
          expect(result.traces).toEqual([]);
        });

        it('does not add a national withholding for a supplier without region', () => {
          const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
            baseInput({ ...sevenPercent, catalog: [irpf7, national7] }),
          );

          expect(result.matches[0].taxId).toBeNull();
          expect(result.traces[0].detail.candidateCodes).toEqual(['IRPF7', 'N7']);
        });
      });
    });

    describe('sign of the read amount against its base', () => {
      const VAT_10 = tax({ id: 'vat-10', percentage: 10, code: 'V10' });
      const canarias = { administrativeAreaLevel1Id: 'region-canarias' };
      const igic7 = tax({
        id: 'igic-7',
        percentage: 7,
        code: 'IGIC7',
        administrativeAreaLevel1Id: 'region-canarias',
      });
      const irpf7 = tax({ id: 'irpf-7', percentage: 7, code: 'IRPF7', category: 'WITHHOLDING' });
      const irpf15 = tax({
        id: 'irpf-15',
        percentage: 15,
        code: 'IRPF15',
        category: 'WITHHOLDING',
      });
      const other15 = tax({ id: 'other-15', percentage: 15, code: 'O15' });

      const breakdownOf = (
        percentage: number,
        base: number | null,
        amount: number | null,
        taxId: string | null = null,
      ) => [{ id: 'brk', percentage, base, amount, taxId }];

      it('matches VAT on a credit line whose tax amount is negative: the base sets the sign', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: {
              subtotal: -13.18,
              totalAmount: -14.5,
              fiscalPositionId: null,
              taxAmount: -1.32,
            },
            positions: [
              {
                id: 'pos-1',
                positionTotal: -13.18,
                taxes: [{ id: 'ptx-1', percentage: 10, amount: -1.32, taxId: null }],
              },
            ],
            breakdowns: [],
            catalog: [VAT_10],
          }),
        );

        expect(result.matches).toEqual([
          { rowKind: 'POSITION_TAX', rowId: 'ptx-1', taxId: 'vat-10' },
        ]);
        expect(result.traces).toEqual([]);
      });

      it('keeps only withholdings for a negative amount on a positive base', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 100, totalAmount: 93, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: breakdownOf(7, 100, -7),
            catalog: [igic7, irpf7],
            supplier: canarias,
          }),
        );

        expect(result.matches[0].taxId).toBe('irpf-7');
      });

      it('keeps only withholdings for a positive amount on a negative base', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: -100, totalAmount: -85, fiscalPositionId: null, taxAmount: 0 },
            positions: [{ id: 'pos-1', positionTotal: -100, taxes: [] }],
            breakdowns: breakdownOf(15, -100, 15),
            catalog: [irpf15, other15],
          }),
        );

        expect(result.matches[0].taxId).toBe('irpf-15');
        expect(result.traces).toEqual([]);
      });

      it('keeps every candidate for a negative amount on a negative base: ambiguous', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: -100, totalAmount: -107, fiscalPositionId: null, taxAmount: 0 },
            positions: [{ id: 'pos-1', positionTotal: -100, taxes: [] }],
            breakdowns: breakdownOf(7, -100, -7),
            catalog: [igic7, irpf7],
            supplier: canarias,
          }),
        );

        expect(result.matches[0].taxId).toBeNull();
        expect(eventTypes(result)).toEqual([EventType.TAX_AMBIGUOUS]);
        expect(result.traces[0].detail.candidateCodes).toEqual(['IGIC7', 'IRPF7']);
      });

      it('keeps every candidate when the row has no base', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 100, totalAmount: 93, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: breakdownOf(7, null, -7),
            catalog: [igic7, irpf7],
            supplier: canarias,
          }),
        );

        expect(eventTypes(result)).toContain(EventType.TAX_AMBIGUOUS);
        expect(result.traces[0].detail.candidateCodes).toEqual(['IGIC7', 'IRPF7']);
      });

      it('keeps every candidate when the base is zero, whatever the sign of the amount', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 0, totalAmount: -7, fiscalPositionId: null, taxAmount: 0 },
            positions: [{ id: 'pos-1', positionTotal: 0, taxes: [] }],
            breakdowns: breakdownOf(7, 0, -7),
            catalog: [igic7, irpf7],
            supplier: canarias,
          }),
        );

        expect(eventTypes(result)).toContain(EventType.TAX_AMBIGUOUS);
        expect(result.traces[0].detail.candidateCodes).toEqual(['IGIC7', 'IRPF7']);
      });

      it('keeps every candidate when the amount is zero', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 100, totalAmount: 100, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: breakdownOf(7, 100, 0),
            catalog: [igic7, irpf7],
            supplier: canarias,
          }),
        );

        expect(eventTypes(result)).toContain(EventType.TAX_AMBIGUOUS);
        expect(result.traces[0].detail.candidateCodes).toEqual(['IGIC7', 'IRPF7']);
      });

      it('never re-matches a stored taxId whose amount has the opposite sign of its base', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 100, totalAmount: 121, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: breakdownOf(21, 100, -21, 'vat-21'),
          }),
        );

        expect(result.matches[0].taxId).toBe('vat-21');
        expect(eventTypes(result)).not.toContain(EventType.TAX_UNMATCHED);
        expect(eventTypes(result)).not.toContain(EventType.TAX_AMBIGUOUS);
      });
    });
  });

  describe('rule 2: row amount = base x percentage', () => {
    it('raises TAX_AMOUNT_MISMATCH for base 100 at 0 % with amount 21, even though the tax matches', () => {
      const zero = tax({ id: 'zero', percentage: 0 });

      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          breakdowns: [{ id: 'brk-0', percentage: 0, base: 100, amount: 21, taxId: null }],
          catalog: [zero],
        }),
      );

      expect(result.matches[0].taxId).toBe('zero');
      expect(result.traces).toEqual([
        {
          eventType: EventType.TAX_AMOUNT_MISMATCH,
          detail: {
            rowKind: 'TAX_BREAKDOWN',
            rowId: 'brk-0',
            percentage: 0,
            base: 100,
            expectedAmount: 0,
            readAmount: 21,
            tolerance: 0.02,
          },
        },
      ]);
      expect(result.requiresReview).toBe(true);
    });

    it('raises it for an unmatched tax too, next to TAX_UNMATCHED', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 110, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-7', percentage: 7, base: 100, amount: 10, taxId: null }],
          legalEntity: { ...baseInput().legalEntity, sendWithUnmatchedTaxes: true },
        }),
      );

      expect(eventTypes(result)).toEqual([EventType.TAX_UNMATCHED, EventType.TAX_AMOUNT_MISMATCH]);
      expect(result.requiresReview).toBe(true);
    });

    it('accepts base 33.33 at 21 % with amount 7.00 because 6.9993 rounds to 7.00', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 33.33, totalAmount: 40.33, fiscalPositionId: null, taxAmount: 0 },
          positions: [{ id: 'pos-1', positionTotal: 33.33, taxes: [] }],
          breakdowns: [{ id: 'brk-21', percentage: 21, base: 33.33, amount: 7, taxId: null }],
        }),
      );

      expect(result.traces).toEqual([]);
    });

    it('accepts a difference equal to the tolerance and rejects one cent beyond it', () => {
      const withAmount = (amount: number) =>
        businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: {
              subtotal: 100,
              totalAmount: 100 + amount,
              fiscalPositionId: null,
              taxAmount: 0,
            },
            breakdowns: [{ id: 'brk-21', percentage: 21, base: 100, amount, taxId: null }],
          }),
        );

      expect(eventTypes(withAmount(21.02))).toEqual([]);
      expect(eventTypes(withAmount(21.03))).toEqual([EventType.TAX_AMOUNT_MISMATCH]);
    });

    it('uses the tolerance of the legal entity', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 121.5, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-21', percentage: 21, base: 100, amount: 21.5, taxId: null }],
          legalEntity: { ...baseInput().legalEntity, rowAmountTolerance: 0.5 },
        }),
      );

      expect(result.traces).toEqual([]);
    });

    it('takes the net amount of the position as the base of a position tax', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          breakdowns: [],
          header: { subtotal: 100, totalAmount: 100, fiscalPositionId: null, taxAmount: 0 },
          positions: [
            {
              id: 'pos-1',
              positionTotal: 100,
              taxes: [{ id: 'ptx-1', percentage: 21, amount: 22, taxId: null }],
            },
          ],
        }),
      );

      expect(result.traces).toEqual([
        {
          eventType: EventType.TAX_AMOUNT_MISMATCH,
          detail: {
            rowKind: 'POSITION_TAX',
            rowId: 'ptx-1',
            percentage: 21,
            base: 100,
            expectedAmount: 21,
            readAmount: 22,
            tolerance: 0.02,
          },
        },
      ]);
    });

    it('compares a position tax at the 4 decimals of a line value: no mismatch from two cent roundings (BR-BPP-PURCHASE-INVOICE-HEADER-085)', () => {
      // 10.0023 x 21 % = 2.100483 -> 2.1005 at 4 decimals. Rounded to cents each, the expected
      // amount would be 2.10 and the read one 2.11: a false mismatch with a zero tolerance.
      const input = baseInput({
        breakdowns: [],
        header: { subtotal: 10.0023, totalAmount: 10.0023, fiscalPositionId: null, taxAmount: 0 },
        positions: [
          {
            id: 'pos-1',
            positionTotal: 10.0023,
            taxes: [{ id: 'ptx-1', percentage: 21, amount: 2.1005, taxId: null }],
          },
        ],
      });

      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes({
        ...input,
        legalEntity: { ...input.legalEntity, rowAmountTolerance: 0 },
      });

      expect(eventTypes(result)).not.toContain(EventType.TAX_AMOUNT_MISMATCH);
    });

    it('does not evaluate a row that has no amount or no base', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 100, fiscalPositionId: null, taxAmount: 0 },
          positions: [
            {
              id: 'pos-1',
              positionTotal: 100,
              taxes: [{ id: 'ptx-1', percentage: 21, amount: null, taxId: null }],
            },
          ],
          breakdowns: [{ id: 'brk-21', percentage: 21, base: null, amount: 21, taxId: null }],
        }),
      );

      expect(eventTypes(result)).toEqual([EventType.TOTAL_AMOUNT_MISMATCH]);
    });

    it('compares magnitudes, so a withholding printed as a negative amount does not mismatch', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 106, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null },
            { id: 'brk-15', percentage: 15, base: 100, amount: -15, taxId: null },
          ],
          catalog: [VAT_21, WITHHOLDING_15],
        }),
      );

      expect(result.traces).toEqual([]);
    });
  });

  describe('rule 3: sums of the document', () => {
    const withTotals = (
      subtotal: number,
      totalAmount: number,
      positionTotals: number[] = [subtotal],
    ) =>
      baseInput({
        header: { subtotal, totalAmount, fiscalPositionId: null, taxAmount: 0 },
        positions: positionTotals.map((positionTotal, index) => ({
          id: `pos-${index}`,
          positionTotal,
          taxes: [],
        })),
      });

    it('adds up an invoice whose global commission is one more negative line with its own tax (Europcar)', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes({
        header: { subtotal: 199.87, totalAmount: 235.54, fiscalPositionId: null, taxAmount: 0 },
        positions: [
          { id: 'rental', positionTotal: 191.21, taxes: [] },
          { id: 'fee', positionTotal: 30, taxes: [] },
          { id: 'commission', positionTotal: -21.34, taxes: [] },
        ],
        breakdowns: [
          { id: 'brk-21', percentage: 21, base: 169.87, amount: 35.67, taxId: null },
          { id: 'brk-0', percentage: 0, base: 30, amount: 0, taxId: null },
        ],
        supplier: { administrativeAreaLevel1Id: null },
        legalEntity: {
          sendWithUnmatchedTaxes: false,
          sendWithAmbiguousTaxes: false,
          rowAmountTolerance: 0.02,
          totalAmountTolerance: 0.1,
        },
        catalog: [VAT_21, tax({ id: 'vat-0', percentage: 0 })],
      });

      expect(eventTypes(result)).not.toContain(EventType.TOTAL_AMOUNT_MISMATCH);
    });

    it('accepts an invoice without taxes whose base equals its total', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes({
        ...withTotals(100, 100),
        breakdowns: [],
        catalog: [],
      });

      expect(result).toEqual({ matches: [], traces: [], requiresReview: false });
    });

    it('uses the header tax amount as the tax term when the invoice has no breakdown rows', () => {
      const input = (totalAmount: number) =>
        baseInput({
          header: { subtotal: 100, totalAmount, fiscalPositionId: null, taxAmount: 21 },
          breakdowns: [],
          catalog: [],
        });

      expect(businessPartnerPortalValidatePurchaseInvoiceTaxes(input(121))).toEqual({
        matches: [],
        traces: [],
        requiresReview: false,
      });
      expect(businessPartnerPortalValidatePurchaseInvoiceTaxes(input(130)).traces).toEqual([
        {
          eventType: EventType.TOTAL_AMOUNT_MISMATCH,
          detail: { check: 'TOTAL', expectedAmount: 121, readAmount: 130, tolerance: 0.1 },
        },
      ]);
    });

    it('ignores the header tax amount when the invoice has breakdown rows', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 121, fiscalPositionId: null, taxAmount: 50 },
        }),
      );

      expect(result.traces).toEqual([]);
    });

    it('rejects an invoice without taxes whose total differs from its base', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes({
        ...withTotals(100, 90),
        breakdowns: [],
        catalog: [],
      });

      expect(result.traces).toEqual([
        {
          eventType: EventType.TOTAL_AMOUNT_MISMATCH,
          detail: { check: 'TOTAL', expectedAmount: 100, readAmount: 90, tolerance: 0.1 },
        },
      ]);
    });

    it('adds the 4-decimal lines up and rounds their sum once, not line by line (BR-BPP-PURCHASE-INVOICE-HEADER-085)', () => {
      // 3 x 33.3333 = 99.9999, which is the subtotal 100.00 in cents; rounding each line to cents
      // first would give 99.99 and a mismatch with a zero tolerance.
      const input = withTotals(100, 121, [33.3333, 33.3333, 33.3333]);
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes({
        ...input,
        legalEntity: { ...input.legalEntity, totalAmountTolerance: 0 },
      });

      expect(eventTypes(result)).not.toContain(EventType.TOTAL_AMOUNT_MISMATCH);
    });

    it('compares the sum of the tax groups, each rounded once, with the subtotal (BR-BPP-PURCHASE-INVOICE-HEADER-085)', () => {
      // Barcelo shape: the groups 2345.4545 and 3508.3636 give 5853.81 (2345.45 + 3508.36); one
      // rounding of the 5853.8181 sum of the lines would give 5853.82.
      const input = baseInput({
        header: { subtotal: 5853.81, totalAmount: 5853.81, fiscalPositionId: null, taxAmount: 0 },
        positions: [
          {
            id: 'pos-1',
            positionTotal: 2345.4545,
            taxes: [{ id: 'a', taxId: 'vat-21', percentage: 21, amount: null }],
          },
          {
            id: 'pos-2',
            positionTotal: 3508.3636,
            taxes: [{ id: 'b', taxId: 'vat-10', percentage: 10, amount: null }],
          },
        ],
        breakdowns: [],
        catalog: [VAT_21, tax({ id: 'vat-10', percentage: 10 })],
      });
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes({
        ...input,
        legalEntity: { ...input.legalEntity, totalAmountTolerance: 0 },
      });

      expect(eventTypes(result)).not.toContain(EventType.TOTAL_AMOUNT_MISMATCH);
    });

    it('rejects lines that do not add up to the subtotal', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        withTotals(100, 121, [60, 30]),
      );

      expect(result.traces).toEqual([
        {
          eventType: EventType.TOTAL_AMOUNT_MISMATCH,
          detail: {
            check: 'LINES_VS_SUBTOTAL',
            expectedAmount: 90,
            readAmount: 100,
            tolerance: 0.1,
          },
        },
      ]);
      expect(result.requiresReview).toBe(true);
    });

    it('accepts a difference inside the total tolerance and rejects one beyond it', () => {
      expect(
        eventTypes(businessPartnerPortalValidatePurchaseInvoiceTaxes(withTotals(100, 121, [99.9]))),
      ).toEqual([]);
      expect(
        eventTypes(
          businessPartnerPortalValidatePurchaseInvoiceTaxes(withTotals(100, 121, [99.89])),
        ),
      ).toEqual([EventType.TOTAL_AMOUNT_MISMATCH]);
    });

    it('subtracts a withholding read as a negative amount', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 106, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null },
            { id: 'brk-15', percentage: 15, base: 100, amount: -15, taxId: null },
          ],
          catalog: [VAT_21, WITHHOLDING_15],
        }),
      );

      expect(result.traces).toEqual([]);
      expect(result.requiresReview).toBe(false);
    });

    it('subtracts a withholding read as a positive amount as well, on a positive base', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 106, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null },
            { id: 'brk-15', percentage: 15, base: 100, amount: 15, taxId: null },
          ],
          catalog: [VAT_21, WITHHOLDING_15],
        }),
      );

      expect(result.traces).toEqual([]);
    });

    it('subtracts a rental withholding too', () => {
      const rental = tax({ id: 'rental', percentage: 19, category: 'RENTAL_WITHHOLDING' });

      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 102, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null },
            { id: 'brk-19', percentage: 19, base: 100, amount: 19, taxId: null },
          ],
          catalog: [VAT_21, rental],
        }),
      );

      expect(result.traces).toEqual([]);
    });

    it('adds a pass-through expense outside the base', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 141, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null },
            { id: 'brk-pt', percentage: 0, base: null, amount: 20, taxId: null },
          ],
          catalog: [VAT_21, PASS_THROUGH_0],
        }),
      );

      expect(result.matches.map((match) => match.taxId)).toEqual(['vat-21', 'suplido']);
      expect(result.traces).toEqual([]);
    });

    it('adds an unmatched row as read, so a negative amount subtracts', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 50, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-x', percentage: 12, base: null, amount: -50, taxId: null }],
          catalog: [],
          legalEntity: { ...baseInput().legalEntity, sendWithUnmatchedTaxes: true },
        }),
      );

      expect(eventTypes(result)).toEqual([EventType.TAX_UNMATCHED]);
      expect(result.requiresReview).toBe(false);
    });

    it('adds an unmatched row with a base as read, not signed by its base', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 50, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-x', percentage: 50, base: 100, amount: -50, taxId: null }],
          catalog: [],
          legalEntity: { ...baseInput().legalEntity, sendWithUnmatchedTaxes: true },
        }),
      );

      expect(eventTypes(result)).toEqual([EventType.TAX_UNMATCHED]);
    });

    it.each([
      ['no base', null],
      ['a base that rounds to zero', 0.004],
    ])('adds a matched non-withholding tax as read when it has %s', (_title, base) => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 79, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-21', percentage: 21, base, amount: -21, taxId: 'vat-21' }],
        }),
      );

      expect(eventTypes(result)).not.toContain(EventType.TOTAL_AMOUNT_MISMATCH);
    });

    it('reports expected and read totals with the withholding subtracted', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 136, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null },
            { id: 'brk-15', percentage: 15, base: 100, amount: -15, taxId: null },
          ],
          catalog: [VAT_21, WITHHOLDING_15],
        }),
      );

      expect(result.traces).toEqual([
        {
          eventType: EventType.TOTAL_AMOUNT_MISMATCH,
          detail: { check: 'TOTAL', expectedAmount: 106, readAmount: 136, tolerance: 0.1 },
        },
      ]);
    });

    describe('sign of each breakdown row comes from its base', () => {
      const creditNote = (irpfAmount: number, totalAmount = -106) =>
        baseInput({
          header: { subtotal: -100, totalAmount, fiscalPositionId: null, taxAmount: 0 },
          positions: [{ id: 'pos-1', positionTotal: -100, taxes: [] }],
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: -100, amount: -21, taxId: null },
            { id: 'brk-15', percentage: 15, base: -100, amount: irpfAmount, taxId: null },
          ],
          catalog: [VAT_21, WITHHOLDING_15],
        });

      it('accepts a credit note: VAT contributes -21 and the withholding +15', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(creditNote(-15));

        expect(result.traces).toEqual([]);
      });

      it('accepts the same credit note with the withholding printed positive', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(creditNote(15));

        expect(result.traces).toEqual([]);
      });

      it('reports the expected credit-note total with the withholding added back', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(creditNote(-15, -136));

        expect(result.traces).toEqual([
          {
            eventType: EventType.TOTAL_AMOUNT_MISMATCH,
            detail: { check: 'TOTAL', expectedAmount: -106, readAmount: -136, tolerance: 0.1 },
          },
        ]);
      });

      it('signs a matched tax printed with the wrong sign by its positive base', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            breakdowns: [{ id: 'brk-21', percentage: 21, base: 100, amount: -21, taxId: 'vat-21' }],
          }),
        );

        expect(result.traces).toEqual([]);
      });

      it('still subtracts the absolute amount of a matched withholding without base', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 100, totalAmount: 85, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: [{ id: 'brk-w', percentage: 15, base: null, amount: 15, taxId: 'irpf-15' }],
            catalog: [WITHHOLDING_15],
          }),
        );

        expect(result.traces).toEqual([]);
      });

      it('still adds a pass-through row without base', () => {
        const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
          baseInput({
            header: { subtotal: 100, totalAmount: 120, fiscalPositionId: null, taxAmount: 0 },
            breakdowns: [{ id: 'brk-pt', percentage: 0, base: null, amount: 20, taxId: 'suplido' }],
            catalog: [PASS_THROUGH_0],
          }),
        );

        expect(result.traces).toEqual([]);
      });
    });
  });

  describe('stored taxId of a row (chosen by a reviewer or by an earlier run)', () => {
    const zeroA = tax({ id: 'zero-a', percentage: 0, code: 'Z-A' });
    const zeroB = tax({ id: 'zero-b', percentage: 0, code: 'Z-B' });
    const zeroInput = (taxId: string | null) =>
      baseInput({
        header: { subtotal: 100, totalAmount: 100, fiscalPositionId: null, taxAmount: 0 },
        breakdowns: [{ id: 'brk-0', percentage: 0, base: 100, amount: 0, taxId }],
        catalog: [zeroA, zeroB],
      });

    it('keeps the stored taxId of an ambiguous row and raises nothing for it', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(zeroInput('zero-b'));

      expect(result).toEqual({
        matches: [{ rowKind: 'TAX_BREAKDOWN', rowId: 'brk-0', taxId: 'zero-b' }],
        traces: [],
        requiresReview: false,
      });
    });

    it('still reports the ambiguity of the same row when nothing is stored', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(zeroInput(null));

      expect(eventTypes(result)).toEqual([EventType.TAX_AMBIGUOUS]);
      expect(result.requiresReview).toBe(true);
    });

    it('keeps the stored taxId of an unmatched row and raises no TAX_UNMATCHED', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 107, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-7', percentage: 7, base: 100, amount: 7, taxId: 'vat-21' }],
        }),
      );

      expect(result.matches).toEqual([
        { rowKind: 'TAX_BREAKDOWN', rowId: 'brk-7', taxId: 'vat-21' },
      ]);
      expect(result.traces).toEqual([]);
      expect(result.requiresReview).toBe(false);
    });

    it('still checks the row amount of a row with a stored taxId', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 130, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [{ id: 'brk-21', percentage: 21, base: 100, amount: 30, taxId: 'vat-21' }],
        }),
      );

      expect(eventTypes(result)).toEqual([EventType.TAX_AMOUNT_MISMATCH]);
    });

    it('takes the sign of the sums from the category of the stored tax', () => {
      const otherRate15 = tax({ id: 'other-15', percentage: 15, code: 'O15' });
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 106, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null },
            { id: 'brk-w', percentage: 15, base: 100, amount: 15, taxId: 'irpf-15' },
          ],
          catalog: [VAT_21, WITHHOLDING_15, otherRate15],
        }),
      );

      expect(result.traces).toEqual([]);
    });

    it('adds the amount as read when the stored tax is not in the catalog', () => {
      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 136, fiscalPositionId: null, taxAmount: 0 },
          breakdowns: [
            { id: 'brk-21', percentage: 21, base: 100, amount: 21, taxId: null },
            { id: 'brk-w', percentage: 15, base: 100, amount: 15, taxId: 'inactive-tax' },
          ],
        }),
      );

      expect(result.traces).toEqual([]);
      expect(result.matches[1].taxId).toBe('inactive-tax');
    });
  });

  describe('all rules run', () => {
    it('collects every reason at once and never stops at the first', () => {
      const exempt = tax({ id: 'exempt', percentage: 0, code: 'E0' });
      const zeroRated = tax({ id: 'zero', percentage: 0, code: 'Z0' });

      const result = businessPartnerPortalValidatePurchaseInvoiceTaxes(
        baseInput({
          header: { subtotal: 100, totalAmount: 999, fiscalPositionId: null, taxAmount: 0 },
          positions: [{ id: 'pos-1', positionTotal: 80, taxes: [] }],
          breakdowns: [
            { id: 'brk-0', percentage: 0, base: 100, amount: 21, taxId: null },
            { id: 'brk-7', percentage: 7, base: 100, amount: 7, taxId: null },
          ],
          catalog: [exempt, zeroRated],
        }),
      );

      expect(eventTypes(result).sort()).toEqual(
        [
          EventType.TAX_AMBIGUOUS,
          EventType.TAX_AMOUNT_MISMATCH,
          EventType.TAX_UNMATCHED,
          EventType.TOTAL_AMOUNT_MISMATCH,
          EventType.TOTAL_AMOUNT_MISMATCH,
        ].sort(),
      );
      expect(result.requiresReview).toBe(true);
    });
  });
});
