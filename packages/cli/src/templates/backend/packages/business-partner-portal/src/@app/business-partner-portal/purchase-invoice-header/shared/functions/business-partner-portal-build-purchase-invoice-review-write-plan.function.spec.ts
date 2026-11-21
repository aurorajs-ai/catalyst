import {
  businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan,
  type BusinessPartnerPortalPurchaseInvoiceReviewWritePlanInput,
} from './business-partner-portal-build-purchase-invoice-review-write-plan.function.js';

const INVOICE = 'inv-1';

const emptyStored = (): BusinessPartnerPortalPurchaseInvoiceReviewWritePlanInput['stored'] => ({
  positions: [],
  positionTaxes: [],
  breakdowns: [],
});

const input = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceReviewWritePlanInput> = {},
): BusinessPartnerPortalPurchaseInvoiceReviewWritePlanInput => {
  let counter = 0;

  return {
    invoiceId: INVOICE,
    stored: emptyStored(),
    desired: { positions: [], taxBreakdowns: [] },
    newId: () => `new-${++counter}`,
    ...overrides,
  };
};

/** The amounts of a bare line: quantity 1 at the line amount, no discount. */
const amounts = (positionTotal: number) => ({
  quantity: 1,
  unitPrice: positionTotal,
  subtotal: positionTotal,
  discountPercent: 0,
  discountAmount: 0,
  positionTotal,
});

const storedLine = (id: string, positionNumber: number, positionTotal = 100) => ({
  id,
  positionNumber,
  description: `line ${id}`,
  ...amounts(positionTotal),
});

const desiredLine = (id: string, positionTotal = 100, taxes: any[] = []) => ({
  id,
  description: `line ${id}`,
  ...amounts(positionTotal),
  taxes,
});

const vatTax = (id: string, amount = 21) => ({
  id,
  taxId: 'vat-21',
  label: null,
  percentage: 21,
  amount,
});

describe('businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan', () => {
  describe('positions', () => {
    it('creates a new line with positionNumber = array order and the amounts it carries', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: { ...emptyStored(), positions: [storedLine('a', 1)] },
          desired: {
            positions: [desiredLine('a'), { ...desiredLine('b', 50), description: 'Transporte' }],
            taxBreakdowns: [],
          },
        }),
      );

      expect(plan.createPositions).toEqual([
        {
          id: 'b',
          purchaseInvoiceHeaderId: INVOICE,
          positionNumber: 2,
          description: 'Transporte',
          quantity: 1,
          unitPrice: 50,
          discountPercent: 0,
          discountAmount: 0,
          subtotal: 50,
          positionTotal: 50,
        },
      ]);
      expect(plan.updatePositions).toEqual([]);
    });

    it('creates a new line with the computed amounts it carries, discount included', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          desired: {
            positions: [
              {
                ...desiredLine('n'),
                quantity: 2,
                unitPrice: 50,
                subtotal: 100,
                discountPercent: 10,
                discountAmount: 10,
                positionTotal: 90,
              },
            ],
            taxBreakdowns: [],
          },
        }),
      );

      expect(plan.createPositions[0]).toMatchObject({
        quantity: 2,
        unitPrice: 50,
        subtotal: 100,
        discountPercent: 10,
        discountAmount: 10,
        positionTotal: 90,
      });
    });

    it('updates the amount columns of a stored line whose quantity, price or discount changed', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: { ...emptyStored(), positions: [storedLine('a', 1)] },
          desired: {
            positions: [
              {
                ...desiredLine('a'),
                quantity: 2,
                unitPrice: 50,
                subtotal: 100,
                discountPercent: 10,
                discountAmount: 10,
                positionTotal: 90,
              },
            ],
            taxBreakdowns: [],
          },
        }),
      );

      // unitPrice 100 -> 50, quantity 1 -> 2, subtotal unchanged (100) so it is not written
      expect(plan.updatePositions).toEqual([
        {
          id: 'a',
          quantity: 2,
          unitPrice: 50,
          discountPercent: 10,
          discountAmount: 10,
          positionTotal: 90,
        },
      ]);
    });

    it('updates only the keys that changed; an untouched line is not written', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: {
            ...emptyStored(),
            positions: [storedLine('a', 1), storedLine('b', 2), storedLine('c', 3)],
          },
          desired: {
            // c moves to the first place, b changes its amount, a keeps its content but shifts.
            positions: [desiredLine('c'), desiredLine('a'), desiredLine('b', 80)],
            taxBreakdowns: [],
          },
        }),
      );

      expect(plan.updatePositions).toEqual([
        { id: 'c', positionNumber: 1 },
        { id: 'a', positionNumber: 2 },
        { id: 'b', positionNumber: 3, unitPrice: 80, subtotal: 80, positionTotal: 80 },
      ]);
    });

    it('writes nothing for an invoice that did not change', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: {
            positions: [storedLine('a', 1)],
            positionTaxes: [
              {
                id: 't1',
                purchaseInvoicePositionId: 'a',
                taxId: 'vat-21',
                label: null,
                percentage: 21,
                amount: 21,
              },
            ],
            breakdowns: [
              { id: 'k1', taxId: 'vat-21', label: null, percentage: 21, base: 100, amount: 21 },
            ],
          },
          desired: {
            positions: [desiredLine('a', 100, [vatTax('t1')])],
            taxBreakdowns: [
              {
                key: 'vat-21',
                taxId: 'vat-21',
                label: null,
                percentage: 21,
                base: 100,
                amount: 21,
              },
            ],
          },
        }),
      );

      expect(plan).toEqual({
        deleteBreakdownIds: [],
        deletePositionTaxIds: [],
        deletePositionIds: [],
        createPositions: [],
        updatePositions: [],
        createPositionTaxes: [],
        updatePositionTaxes: [],
        createBreakdowns: [],
        updateBreakdowns: [],
      });
    });

    it('deletes a removed line together with its taxes', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: {
            ...emptyStored(),
            positions: [storedLine('a', 1), storedLine('b', 2)],
            positionTaxes: [
              {
                id: 't-a',
                purchaseInvoicePositionId: 'a',
                taxId: 'vat-21',
                label: null,
                percentage: 21,
                amount: 21,
              },
              {
                id: 't-b1',
                purchaseInvoicePositionId: 'b',
                taxId: 'vat-21',
                label: null,
                percentage: 21,
                amount: 21,
              },
              {
                id: 't-b2',
                purchaseInvoicePositionId: 'b',
                taxId: null,
                label: 'x',
                percentage: 7,
                amount: 7,
              },
            ],
          },
          desired: { positions: [desiredLine('a', 100, [vatTax('t-a')])], taxBreakdowns: [] },
        }),
      );

      expect(plan.deletePositionIds).toEqual(['b']);
      expect(plan.deletePositionTaxIds).toEqual(['t-b1', 't-b2']);
      expect(plan.updatePositions).toEqual([]);
    });
  });

  describe('position taxes', () => {
    it('creates the taxes of a new line and of a kept line, linked to their line', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: { ...emptyStored(), positions: [storedLine('a', 1)] },
          desired: {
            positions: [
              desiredLine('a', 100, [vatTax('t-new-a')]),
              desiredLine('b', 50, [vatTax('t-new-b', 10.5)]),
            ],
            taxBreakdowns: [],
          },
        }),
      );

      expect(plan.createPositionTaxes).toEqual([
        {
          id: 't-new-a',
          purchaseInvoicePositionId: 'a',
          taxId: 'vat-21',
          label: null,
          percentage: 21,
          amount: 21,
        },
        {
          id: 't-new-b',
          purchaseInvoicePositionId: 'b',
          taxId: 'vat-21',
          label: null,
          percentage: 21,
          amount: 10.5,
        },
      ]);
    });

    it('a row now chosen from the catalog gets the catalog percentage and a NULL label', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: {
            ...emptyStored(),
            positions: [storedLine('a', 1)],
            positionTaxes: [
              {
                id: 't1',
                purchaseInvoicePositionId: 'a',
                taxId: null,
                label: 'Tasa local',
                percentage: 7,
                amount: 7,
              },
            ],
          },
          desired: { positions: [desiredLine('a', 100, [vatTax('t1')])], taxBreakdowns: [] },
        }),
      );

      expect(plan.updatePositionTaxes).toEqual([
        { id: 't1', taxId: 'vat-21', label: null, percentage: 21, amount: 21 },
      ]);
      expect(plan.createPositionTaxes).toEqual([]);
      expect(plan.deletePositionTaxIds).toEqual([]);
    });

    it('deletes a stored tax that the kept line no longer carries', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: {
            ...emptyStored(),
            positions: [storedLine('a', 1)],
            positionTaxes: [
              {
                id: 't1',
                purchaseInvoicePositionId: 'a',
                taxId: 'vat-21',
                label: null,
                percentage: 21,
                amount: 21,
              },
              {
                id: 't2',
                purchaseInvoicePositionId: 'a',
                taxId: 'irpf',
                label: null,
                percentage: 15,
                amount: 15,
              },
            ],
          },
          desired: { positions: [desiredLine('a', 100, [vatTax('t1')])], taxBreakdowns: [] },
        }),
      );

      expect(plan.deletePositionTaxIds).toEqual(['t2']);
    });
  });

  describe('breakdown', () => {
    const desiredRow = (key: string, taxId: string | null, percentage: number, amount: number) => ({
      key,
      taxId,
      label: null,
      percentage,
      base: 100,
      amount,
    });

    it('matches rows by key: keeps id and label, updates the changed values, deletes leftovers, creates the missing', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: {
            ...emptyStored(),
            breakdowns: [
              {
                id: 'k-vat',
                taxId: 'vat-21',
                label: 'IVA leído',
                percentage: 21,
                base: 90,
                amount: 18.9,
              },
              { id: 'k-old', taxId: 'vat-4', label: null, percentage: 4, base: 10, amount: 0.4 },
            ],
          },
          desired: {
            positions: [],
            taxBreakdowns: [
              desiredRow('vat-21', 'vat-21', 21, 21),
              desiredRow('irpf-15', 'irpf-15', 15, 15),
            ],
          },
        }),
      );

      // No `label` key: the stored label of a matched row is kept.
      expect(plan.updateBreakdowns).toEqual([{ id: 'k-vat', base: 100, amount: 21 }]);
      expect(plan.deleteBreakdownIds).toEqual(['k-old']);
      expect(plan.createBreakdowns).toEqual([
        {
          id: 'new-1',
          purchaseInvoiceHeaderId: INVOICE,
          taxId: 'irpf-15',
          label: null,
          percentage: 15,
          base: 100,
          amount: 15,
        },
      ]);
    });

    it('matches a stored unmatched row by UNMATCHED:<percentage>', () => {
      const plan = businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(
        input({
          stored: {
            ...emptyStored(),
            breakdowns: [
              { id: 'k-7', taxId: null, label: 'Tasa local', percentage: 7, base: 100, amount: 7 },
            ],
          },
          desired: {
            positions: [],
            taxBreakdowns: [{ ...desiredRow('UNMATCHED:7', null, 7, 7.5), label: 'Tasa local' }],
          },
        }),
      );

      expect(plan.updateBreakdowns).toEqual([{ id: 'k-7', amount: 7.5 }]);
      expect(plan.createBreakdowns).toEqual([]);
      expect(plan.deleteBreakdownIds).toEqual([]);
    });
  });
});
