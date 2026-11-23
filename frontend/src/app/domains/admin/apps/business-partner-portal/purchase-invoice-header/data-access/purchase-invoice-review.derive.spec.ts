import { type CustomFieldCaptureDefinition } from '@aurora';
import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { describe, expect, it } from 'vitest';
import {
  addPosition,
  breakdownTaxText,
  buildReviewModel,
  describeDoubtOperation,
  detectLineColumns,
  fieldLabelKey,
  flowActionsOf,
  formatAmount,
  groupLineTaxWarningCauses,
  groupReviewWarnings,
  isInvoiceEditable,
  legalEntityOptionOf,
  lineTaxText,
  lineTaxWarningCauseText,
  mergePreviewIntoView,
  movePosition,
  reconcileBreakdowns,
  reconcilePositionAmounts,
  removePosition,
  removeUnmatchedTax,
  reviewWarningText,
  selectBillingAddress,
  selectLegalEntity,
  selectSupplier,
  setPositionTaxes,
  supplierOptionOf,
  taxOptionOf,
  taxOptionsOf,
  toPreviewPayload,
  toSavePayload,
  viewFromModel,
  type PurchaseInvoiceReviewPreview,
  type PurchaseInvoiceReviewWarning,
} from './purchase-invoice-review.derive';

const HEADER_DEFINITION: CustomFieldCaptureDefinition = {
  definitionId: 'def-header',
  rowId: 1,
  type: 'text',
  label: 'Header note',
  required: false,
};
const LINE_DEFINITION: CustomFieldCaptureDefinition = {
  definitionId: 'def-line',
  rowId: 2,
  type: 'text',
  label: 'Cost center',
  required: false,
};
const DEFINITIONS = { header: [HEADER_DEFINITION], line: [LINE_DEFINITION] };

/** Positions are stored out of order on purpose: the model sorts them by `positionNumber`. */
function loadedInvoice(
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceHeader> = {},
): BusinessPartnerPortalPurchaseInvoiceHeader {
  return {
    id: 'inv-1',
    legalEntityId: 'le-1',
    businessPartnerId: 'bp-1',
    supplierInvoiceNumber: 'SI-1',
    originalSupplierInvoiceNumber: 'ORIG-1',
    invoiceDate: '2026-09-01T00:00:00.000Z',
    registrationDate: null,
    dueDate: '2026-10-01T00:00:00.000Z',
    paymentMethodId: 'pm-1',
    fiscalPositionId: 'fp-1',
    notes: null,
    hasManualTaxAmounts: false,
    subtotal: 150,
    taxAmount: 26,
    totalAmount: 176,
    customFieldValues: [{ id: 'cv-h', definitionId: 'def-header', valueText: 'header text' }],
    positions: [
      {
        id: 'pos-2',
        positionNumber: 2,
        description: 'Second',
        quantity: 5,
        unitPrice: 10,
        productCode: 'P-2',
        subtotal: 50,
        discountPercent: 0,
        discountAmount: 0,
        positionTotal: 50,
        taxes: [{ id: 'ptx-2', taxId: 'tax-10', label: 'VAT 10', percentage: 10, amount: 5 }],
        customFieldValues: [],
      },
      {
        id: 'pos-1',
        positionNumber: 1,
        description: 'First',
        quantity: 1,
        unitPrice: 100,
        productCode: 'P-1',
        subtotal: 100,
        discountPercent: 0,
        discountAmount: 0,
        positionTotal: 100,
        taxes: [
          { id: 'ptx-1', taxId: 'tax-21', label: 'VAT 21', percentage: 21, amount: 21 },
          { id: 'ptx-u', taxId: null, label: 'Unmatched', percentage: 7.5, amount: 7.5 },
        ],
        customFieldValues: [{ id: 'cv-l', definitionId: 'def-line', valueText: 'CC-1' }],
      },
    ],
    taxBreakdowns: [
      { id: 'brk-1', taxId: 'tax-21', label: 'VAT 21', percentage: 21, base: 100, amount: 21 },
      { id: 'brk-u', taxId: null, label: 'Unmatched', percentage: 7.5, base: 100, amount: 7.5 },
    ],
    ...overrides,
  } as unknown as BusinessPartnerPortalPurchaseInvoiceHeader;
}

describe('buildReviewModel', () => {
  it('orders the lines by positionNumber and keeps the stored ids, taxes and read-only columns', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    expect(model.positions.map(({ id, positionNumber }) => [id, positionNumber])).toEqual([
      ['pos-1', 1],
      ['pos-2', 2],
    ]);
    expect(model.positions[0]).toMatchObject({
      description: 'First',
      positionTotal: 100,
      quantity: 1,
      unitPrice: 100,
      discountPercent: 0,
      discountAmount: 0,
      // A loaded line starts with its stored percent as the discount the person wrote.
      discountSource: 'percent',
      productCode: 'P-1',
    });
    expect(model.positions[0].taxes.map(({ id, taxId }) => [id, taxId])).toEqual([
      ['ptx-1', 'tax-21'],
      ['ptx-u', null],
    ]);
  });

  it('starts a line printed with an amount-only discount with the amount as the written figure', () => {
    const base = loadedInvoice();
    const invoice = loadedInvoice({
      positions: base.positions?.map((position) =>
        position?.id === 'pos-2'
          ? { ...position, discountPercent: 0, discountAmount: 5 }
          : position,
      ),
    });

    const model = buildReviewModel(invoice, DEFINITIONS);

    expect(model.positions.map(({ id, discountSource }) => [id, discountSource])).toEqual([
      ['pos-1', 'percent'],
      ['pos-2', 'amount'],
    ]);
  });

  it('keeps the percent as the written figure when the stored percent is not 0', () => {
    const base = loadedInvoice();
    const invoice = loadedInvoice({
      positions: base.positions?.map((position) =>
        position?.id === 'pos-2'
          ? { ...position, discountPercent: 10, discountAmount: 5 }
          : position,
      ),
    });

    const model = buildReviewModel(invoice, DEFINITIONS);

    expect(model.positions[1].discountSource).toBe('percent');
  });

  it('copies the header fields and starts with no selection flag', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    expect(model).toMatchObject({
      id: 'inv-1',
      legalEntityId: 'le-1',
      businessPartnerId: 'bp-1',
      supplierInvoiceNumber: 'SI-1',
      originalSupplierInvoiceNumber: 'ORIG-1',
      paymentMethodId: 'pm-1',
      fiscalPositionId: 'fp-1',
      hasManualTaxAmounts: false,
      isSupplierSelected: false,
      isLegalEntitySelected: false,
    });
    // A null text is edited as an empty string.
    expect(model.notes).toBe('');
  });

  it('keys the breakdown rows by taxId, or UNMATCHED:<percentage> without one', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    expect(model.taxBreakdowns.map(({ key, amount }) => [key, amount])).toEqual([
      ['tax-21', 21],
      ['UNMATCHED:7.5', 7.5],
    ]);
  });

  it('seeds the header and the line custom fields from the loaded values and the definitions', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    expect(model.customFieldValues).toEqual({ 'def-header': 'header text' });
    expect(model.positions[0].customFieldValues).toEqual({ 'def-line': 'CC-1' });
    expect(model.positions[1].customFieldValues).toEqual({ 'def-line': '' });
  });

  it('builds an empty model body when the relations were not loaded', () => {
    const model = buildReviewModel(
      loadedInvoice({
        positions: undefined,
        taxBreakdowns: undefined,
        customFieldValues: undefined,
      }),
      DEFINITIONS,
    );

    expect(model.positions).toEqual([]);
    expect(model.taxBreakdowns).toEqual([]);
  });
});

describe('toSavePayload', () => {
  it('sends the lines in positionNumber order with their client ids and no positionNumber field', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const reordered = {
      ...model,
      positions: [
        { ...model.positions[0], positionNumber: 3 },
        { ...model.positions[1], positionNumber: 1 },
        { ...model.positions[0], id: 'pos-new', positionNumber: 2 },
      ],
    };

    const payload = toSavePayload(reordered, DEFINITIONS);

    expect(payload.positions.map(({ id }) => id)).toEqual(['pos-2', 'pos-new', 'pos-1']);
    expect(payload.positions[0]).not.toHaveProperty('positionNumber');
  });

  it('sends isSupplierSelected and isLegalEntitySelected as false until a selector selection', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    expect(toSavePayload(model, DEFINITIONS)).toMatchObject({
      isSupplierSelected: false,
      isLegalEntitySelected: false,
    });
  });

  it('flags the supplier as selected even when the selection is the same supplier', () => {
    const model = selectSupplier(buildReviewModel(loadedInvoice(), DEFINITIONS), 'bp-1');

    expect(toSavePayload(model, DEFINITIONS)).toMatchObject({
      businessPartnerId: 'bp-1',
      isSupplierSelected: true,
      isLegalEntitySelected: false,
    });
  });

  it('flags the legal entity as selected without touching the supplier flag', () => {
    const model = selectLegalEntity(buildReviewModel(loadedInvoice(), DEFINITIONS), 'le-2');

    expect(toSavePayload(model, DEFINITIONS)).toMatchObject({
      legalEntityId: 'le-2',
      isSupplierSelected: false,
      isLegalEntitySelected: true,
    });
  });

  it('carries no amount at all (not even the line total), and only id and taxId per line tax', () => {
    const payload = toSavePayload(buildReviewModel(loadedInvoice(), DEFINITIONS), DEFINITIONS);
    const keys = new Set<string>();
    JSON.stringify(payload, (key, value: unknown) => {
      keys.add(key);
      return value;
    });

    for (const forbidden of [
      'subtotal',
      'taxAmount',
      'totalAmount',
      'amount',
      'base',
      'percentage',
      'label',
      'extractedData',
      'supplierTin',
      'supplierLegalName',
    ]) {
      expect(keys.has(forbidden), forbidden).toBe(false);
    }
    expect(keys.has('positionTotal')).toBe(false);
    expect(payload.positions[0].taxes).toEqual([
      { id: 'ptx-1', taxId: 'tax-21' },
      { id: 'ptx-u', taxId: null },
    ]);
    expect(payload.taxBreakdownAmounts).toEqual([]);
  });

  it('sends quantity, unit price and only the discount percent while percent is the source', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const edited = {
      ...model,
      positions: model.positions.map((position) =>
        position.id === 'pos-1'
          ? { ...position, quantity: 3, unitPrice: 12.5, discountPercent: 10, discountAmount: 3.75 }
          : position,
      ),
    };

    const [line] = toSavePayload(edited, DEFINITIONS).positions;

    expect(line).toMatchObject({ id: 'pos-1', quantity: 3, unitPrice: 12.5, discountPercent: 10 });
    expect(line).not.toHaveProperty('discountAmount');
  });

  it('sends only the discount amount once the amount is the source', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const edited = {
      ...model,
      positions: model.positions.map((position) =>
        position.id === 'pos-1'
          ? {
              ...position,
              discountSource: 'amount' as const,
              discountPercent: 5,
              discountAmount: 7,
            }
          : position,
      ),
    };

    const [line] = toSavePayload(edited, DEFINITIONS).positions;

    expect(line.discountAmount).toBe(7);
    expect(line).not.toHaveProperty('discountPercent');
  });

  it('omits the discount key the person did not write from the preview payload too', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const [percentLine, amountLine] = toPreviewPayload({
      ...model,
      positions: model.positions.map((position, index) =>
        index === 1 ? { ...position, discountSource: 'amount' as const } : position,
      ),
    }).positions;

    expect(percentLine).not.toHaveProperty('discountAmount');
    expect(amountLine).not.toHaveProperty('discountPercent');
  });

  it('rounds the sent figures to the scale of their column so preview and save agree', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const edited = {
      ...model,
      positions: model.positions.map((position, index) =>
        index === 0
          ? { ...position, quantity: 1.23456, unitPrice: 1.00005, discountPercent: 12.345 }
          : {
              ...position,
              discountSource: 'amount' as const,
              discountAmount: -0.00005,
            },
      ),
    };

    const [first, second] = toSavePayload(edited, DEFINITIONS).positions;

    expect(first).toMatchObject({ quantity: 1.2346, unitPrice: 1.0001, discountPercent: 12.35 });
    expect(second.discountAmount).toBe(-0.0001);
    expect(toPreviewPayload(edited).positions[0]).toMatchObject({
      quantity: 1.2346,
      unitPrice: 1.0001,
      discountPercent: 12.35,
    });
  });

  /* #region AI customizations */
  it('re-sends the 4-decimal unit price and discount amount of an unedited line untouched', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const loaded = {
      ...model,
      positions: model.positions.map((position) => ({
        ...position,
        unitPrice: 818.1818,
        discountSource: 'amount' as const,
        discountAmount: 12.3456,
      })),
    };

    const [line] = toSavePayload(loaded, DEFINITIONS).positions;

    expect(line).toMatchObject({ unitPrice: 818.1818, discountAmount: 12.3456 });
    expect(toPreviewPayload(loaded).positions[0]).toMatchObject({
      unitPrice: 818.1818,
      discountAmount: 12.3456,
    });
  });
  /* #endregion AI customizations */

  it('sends discount percent 0 for a line with no discount, and 0 for an emptied discount input', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const emptied = {
      ...model,
      positions: model.positions.map((position) => ({ ...position, discountPercent: null })),
    };

    const lines = toSavePayload(emptied, DEFINITIONS).positions;

    expect(
      lines.map(({ discountPercent, discountAmount }) => [discountPercent, discountAmount]),
    ).toEqual([
      [0, undefined],
      [0, undefined],
    ]);
  });

  it('sends the typed breakdown amounts only in manual mode', () => {
    const model = buildReviewModel(loadedInvoice({ hasManualTaxAmounts: true }), DEFINITIONS);
    const withoutAmount = {
      ...model,
      taxBreakdowns: [
        ...model.taxBreakdowns,
        { ...model.taxBreakdowns[0], key: 'tax-x', amount: null },
      ],
    };

    const payload = toSavePayload(withoutAmount, DEFINITIONS);

    expect(payload.hasManualTaxAmounts).toBe(true);
    expect(payload.taxBreakdownAmounts).toEqual([
      { key: 'tax-21', amount: 21 },
      { key: 'UNMATCHED:7.5', amount: 7.5 },
    ]);
  });

  it('stores an emptied text as null so the backend does not write an empty string', () => {
    const model = {
      ...buildReviewModel(loadedInvoice(), DEFINITIONS),
      supplierInvoiceNumber: '  ',
      originalSupplierInvoiceNumber: '',
      notes: '',
    };

    expect(toSavePayload(model, DEFINITIONS)).toMatchObject({
      supplierInvoiceNumber: null,
      originalSupplierInvoiceNumber: null,
      notes: null,
    });
  });

  it('submits a custom-field value only when it differs from the loaded one, per header and per line', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const edited = {
      ...model,
      customFieldValues: { 'def-header': 'header edited' },
      positions: [
        { ...model.positions[0], customFieldValues: { 'def-line': 'CC-9' } },
        model.positions[1],
      ],
    };

    const payload = toSavePayload(edited, DEFINITIONS);

    expect(payload.customFieldValues).toEqual([
      { definitionId: 'def-header', value: 'header edited' },
    ]);
    expect(payload.positions[0].customFieldValues).toEqual([
      { definitionId: 'def-line', value: 'CC-9' },
    ]);
    expect(payload.positions[1].customFieldValues).toEqual([]);
  });

  it('submits nothing for a custom field the user left alone', () => {
    const payload = toSavePayload(buildReviewModel(loadedInvoice(), DEFINITIONS), DEFINITIONS);

    expect(payload.customFieldValues).toEqual([]);
    expect(payload.positions.flatMap(({ customFieldValues }) => customFieldValues)).toEqual([]);
  });
});

describe('manual breakdown amounts of a pass-through row', () => {
  const manual = () => buildReviewModel(loadedInvoice({ hasManualTaxAmounts: true }), DEFINITIONS);

  it('are never sent on save: the backend uses the base for that row', () => {
    const payload = toSavePayload(manual(), DEFINITIONS, new Set(['tax-21']));

    expect(payload.taxBreakdownAmounts).toEqual([{ key: 'UNMATCHED:7.5', amount: 7.5 }]);
  });

  it('are never sent on preview either', () => {
    const payload = toPreviewPayload(manual(), new Set(['tax-21']));

    expect(payload.taxBreakdownAmounts).toEqual([{ key: 'UNMATCHED:7.5', amount: 7.5 }]);
  });
});

describe('toPreviewPayload', () => {
  it('sends only what the derivation needs: ids, totals, taxIds, the selection and the manual amounts', () => {
    const model = buildReviewModel(loadedInvoice({ hasManualTaxAmounts: true }), DEFINITIONS);

    expect(toPreviewPayload(selectSupplier(model, 'bp-2'))).toEqual({
      id: 'inv-1',
      legalEntityId: 'le-1',
      businessPartnerId: 'bp-2',
      fiscalPositionId: 'fp-1',
      hasManualTaxAmounts: true,
      positions: [
        {
          id: 'pos-1',
          quantity: 1,
          unitPrice: 100,
          discountPercent: 0,
          taxes: [
            { id: 'ptx-1', taxId: 'tax-21' },
            { id: 'ptx-u', taxId: null },
          ],
        },
        {
          id: 'pos-2',
          quantity: 5,
          unitPrice: 10,
          discountPercent: 0,
          taxes: [{ id: 'ptx-2', taxId: 'tax-10' }],
        },
      ],
      taxBreakdownAmounts: [
        { key: 'tax-21', amount: 21 },
        { key: 'UNMATCHED:7.5', amount: 7.5 },
      ],
    });
  });
});

const PREVIEW: PurchaseInvoiceReviewPreview = {
  positions: [
    {
      id: 'pos-1',
      taxes: [{ id: 'ptx-1', taxId: 'tax-21', label: 'VAT 21', percentage: 21, amount: 20 }],
    },
  ],
  taxBreakdowns: [
    { key: 'tax-21', taxId: 'tax-21', label: 'VAT 21', percentage: 21, base: 100, amount: 21 },
  ],
  unassignedReadTaxBreakdowns: [{ label: null, percentage: null, base: null, amount: 23.73 }],
  subtotal: 100,
  taxAmount: 21,
  totalAmount: 121,
  warnings: [
    {
      code: 'TAX_AMOUNT_MISMATCH',
      rowKind: 'POSITION_TAX',
      rowId: 'ptx-1',
      detail: { expected: 21 },
    },
    { code: 'TAX_UNMATCHED', rowKind: 'TAX_BREAKDOWN', rowId: 'UNMATCHED:7.5', detail: {} },
    { code: 'TOTAL_AMOUNT_MISMATCH', rowKind: null, rowId: null, detail: { check: 'TOTAL' } },
    {
      code: 'TAX_AMOUNT_MISMATCH',
      rowKind: 'POSITION_TAX',
      rowId: 'ptx-1',
      detail: { second: true },
    },
  ],
  supplierTin: { verdict: 'MISMATCH', readTin: 'READ-1', masterTin: 'MASTER-1' },
  legalEntityTin: { verdict: 'NO_VERDICT', readTin: null, masterTin: null },
} as unknown as PurchaseInvoiceReviewPreview;

describe('groupReviewWarnings', () => {
  it('groups the warnings by target: line tax, breakdown row or the whole invoice', () => {
    const grouped = groupReviewWarnings(PREVIEW.warnings);

    expect(grouped.positionTaxes['ptx-1'].map(({ code }) => code)).toEqual([
      'TAX_AMOUNT_MISMATCH',
      'TAX_AMOUNT_MISMATCH',
    ]);
    expect(grouped.breakdowns['UNMATCHED:7.5'].map(({ code }) => code)).toEqual(['TAX_UNMATCHED']);
    expect(grouped.invoice.map(({ code }) => code)).toEqual(['TOTAL_AMOUNT_MISMATCH']);
  });

  it('returns empty groups for no warnings', () => {
    expect(groupReviewWarnings([])).toEqual({ positionTaxes: {}, breakdowns: {}, invoice: [] });
  });
});

describe('groupLineTaxWarningCauses', () => {
  // The backend puts the row's own id in every line-tax warning detail.
  const unmatched = { code: 'TAX_UNMATCHED', rowKind: 'POSITION_TAX' };
  const line = (id: string, ...taxes: { id: string; taxId?: string | null; label: string }[]) => ({
    id,
    taxes: taxes.map((tax) => ({ ...tax, percentage: 0, amount: 0 })),
  });
  const warn = (
    rowId: string,
    overrides: Record<string, unknown> = {},
    detail: Record<string, unknown> = {},
  ) =>
    ({
      ...unmatched,
      rowId,
      detail: { rowKind: 'POSITION_TAX', rowId, percentage: 0, sent: {}, ...detail },
      ...overrides,
    }) as unknown as PurchaseInvoiceReviewWarning;
  const group = (warnings: PurchaseInvoiceReviewWarning[]) =>
    groupReviewWarnings(warnings).positionTaxes;

  it('returns one row with the line count when one cause repeats on many lines', () => {
    const positions = ['a', 'b', 'c'].map((id) =>
      line(`pos-${id}`, { id: `tx-${id}`, label: 'IGIC' }),
    );

    const causes = groupLineTaxWarningCauses(
      positions,
      group(['a', 'b', 'c'].map((id) => warn(`tx-${id}`))),
      {},
    );

    expect(causes).toHaveLength(1);
    expect(causes[0]).toMatchObject({ lineCount: 3, warning: { code: 'TAX_UNMATCHED' } });
    expect(causes[0].tax.label).toBe('IGIC');
  });

  it('returns one row per cause, in order of first appearance', () => {
    const positions = [
      line('p1', { id: 't1', label: 'IGIC' }),
      line('p2', { id: 't2', label: 'IGIC' }),
      line('p3', { id: 't3', label: 'IGIC' }),
    ];
    const warnings = [
      warn('t1'),
      warn('t2', { code: 'TAX_AMOUNT_MISMATCH' }, { expectedAmount: 1, readAmount: 2 }),
      warn('t3'),
    ];

    const causes = groupLineTaxWarningCauses(positions, group(warnings), {});

    expect(causes.map(({ warning, lineCount }) => [warning.code, lineCount])).toEqual([
      ['TAX_UNMATCHED', 2],
      ['TAX_AMOUNT_MISMATCH', 1],
    ]);
  });

  it('splits the same warning on two different taxes into two rows', () => {
    const positions = [
      line('p1', { id: 't1', label: 'IGIC' }),
      line('p2', { id: 't2', label: 'IRPF' }),
    ];

    const causes = groupLineTaxWarningCauses(positions, group([warn('t1'), warn('t2')]), {});

    expect(causes.map(({ tax }) => tax.label)).toEqual(['IGIC', 'IRPF']);
  });

  it('counts a line with two warned taxes once in each cause, and a repeat on one line once', () => {
    const positions = [
      line(
        'p1',
        { id: 't1', label: 'IGIC' },
        { id: 't2', label: 'IRPF' },
        { id: 't3', label: 'IGIC' },
      ),
    ];

    const causes = groupLineTaxWarningCauses(
      positions,
      group([warn('t1'), warn('t2'), warn('t3')]),
      {},
    );

    expect(causes.map(({ tax, lineCount }) => [tax.label, lineCount])).toEqual([
      ['IGIC', 1],
      ['IRPF', 1],
    ]);
  });

  it('names a catalog tax with the catalog name when grouping', () => {
    const positions = [
      line('p1', { id: 't1', taxId: 'x1', label: 'a' }),
      line('p2', { id: 't2', taxId: 'x2', label: 'b' }),
    ];

    const causes = groupLineTaxWarningCauses(positions, group([warn('t1'), warn('t2')]), {
      x1: 'VAT',
      x2: 'VAT',
    });

    expect(causes).toHaveLength(1);
    expect(causes[0].lineCount).toBe(2);
  });

  it('groups amount mismatches with different figures on the same tax into one row', () => {
    const positions = [
      line('p1', { id: 't1', label: 'IGIC' }),
      line('p2', { id: 't2', label: 'IGIC' }),
    ];
    const warnings = [
      warn('t1', { code: 'TAX_AMOUNT_MISMATCH' }, { expectedAmount: 1, readAmount: 2 }),
      warn('t2', { code: 'TAX_AMOUNT_MISMATCH' }, { expectedAmount: 5, readAmount: 9 }),
    ];

    const causes = groupLineTaxWarningCauses(positions, group(warnings), {});

    expect(causes).toHaveLength(1);
    expect(causes[0]).toMatchObject({ lineCount: 2, warning: { code: 'TAX_AMOUNT_MISMATCH' } });
  });

  it('returns nothing when no tax has a warning', () => {
    expect(groupLineTaxWarningCauses([line('p1', { id: 't1', label: 'IGIC' })], {}, {})).toEqual(
      [],
    );
    expect(groupLineTaxWarningCauses([], group([warn('t1')]), {})).toEqual([]);
  });
});

describe('mergePreviewIntoView', () => {
  const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

  it('takes the derived taxes of a line from the preview and keeps the stored ones for a line it omits', () => {
    const view = mergePreviewIntoView(model, PREVIEW);

    expect(view.positions[0].id).toBe('pos-1');
    expect(view.positions[0].taxes).toEqual(PREVIEW.positions[0].taxes);
    // pos-2 is not in the preview: its stored taxes stay.
    expect(view.positions[1].taxes.map(({ id, amount }) => [id, amount])).toEqual([['ptx-2', 5]]);
  });

  it('takes breakdown, totals and verdicts from the preview and never recomputes them', () => {
    const view = mergePreviewIntoView(model, PREVIEW);

    expect(view.taxBreakdowns).toEqual(PREVIEW.taxBreakdowns);
    expect(view).toMatchObject({
      subtotal: 100,
      taxAmount: 21,
      totalAmount: 121,
      supplierTin: { verdict: 'MISMATCH', readTin: 'READ-1', masterTin: 'MASTER-1' },
    });
  });

  it('takes the unassigned read rows from the preview, as the backend found them', () => {
    const view = mergePreviewIntoView(model, PREVIEW);

    expect(view.unassignedReadTaxBreakdowns).toEqual([
      { label: null, percentage: null, base: null, amount: 23.73 },
    ]);
  });

  it('groups the preview warnings by target', () => {
    const view = mergePreviewIntoView(model, PREVIEW);

    expect(Object.keys(view.warnings.positionTaxes)).toEqual(['ptx-1']);
    expect(view.warnings.invoice).toHaveLength(1);
  });
});

describe('viewFromModel', () => {
  it('shows the stored amounts with no warning before any preview', () => {
    const view = viewFromModel(buildReviewModel(loadedInvoice(), DEFINITIONS));

    expect(view).toMatchObject({ subtotal: 150, taxAmount: 26, totalAmount: 176 });
    expect(view.warnings).toEqual({ positionTaxes: {}, breakdowns: {}, invoice: [] });
    expect(view.taxBreakdowns.map(({ key }) => key)).toEqual(['tax-21', 'UNMATCHED:7.5']);
  });

  it('lists no unassigned read row before a preview: only the backend finds them', () => {
    const view = viewFromModel(buildReviewModel(loadedInvoice(), DEFINITIONS));

    expect(view.unassignedReadTaxBreakdowns).toEqual([]);
  });
});

describe('addPosition', () => {
  it('appends an empty line last, numbered after the others, with the stored defaults of its read-only columns', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    const next = addPosition(model, 'pos-new', DEFINITIONS);

    expect(next.positions.map(({ id, positionNumber }) => [id, positionNumber])).toEqual([
      ['pos-1', 1],
      ['pos-2', 2],
      ['pos-new', 3],
    ]);
    expect(next.positions[2]).toMatchObject({
      description: '',
      positionTotal: 0,
      quantity: 1,
      unitPrice: 0,
      discountPercent: 0,
      discountAmount: 0,
      discountSource: 'percent',
      productCode: null,
      taxes: [],
      customFieldValues: { 'def-line': '' },
    });
    // The model it came from is not touched.
    expect(model.positions).toHaveLength(2);
  });
});

describe('removePosition', () => {
  it('drops the line and renumbers the rest from 1 without gaps', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    const next = removePosition(model, 'pos-1');

    expect(next.positions.map(({ id, positionNumber }) => [id, positionNumber])).toEqual([
      ['pos-2', 1],
    ]);
  });
});

describe('movePosition', () => {
  it('moves a line to a new place and stores the new order as positionNumber', () => {
    const model = addPosition(buildReviewModel(loadedInvoice(), DEFINITIONS), 'pos-3', DEFINITIONS);

    const next = movePosition(model, 2, 0);

    expect(next.positions.map(({ id, positionNumber }) => [id, positionNumber])).toEqual([
      ['pos-3', 1],
      ['pos-1', 2],
      ['pos-2', 3],
    ]);
    // What leaves in the save payload follows that order.
    expect(toSavePayload(next, DEFINITIONS).positions.map(({ id }) => id)).toEqual([
      'pos-3',
      'pos-1',
      'pos-2',
    ]);
  });
});

describe('setPositionTaxes', () => {
  const catalog = [
    { id: 'tax-21', name: 'VAT 21', percentage: 21 },
    { id: 'tax-4', name: 'VAT 4', percentage: 4 },
    { id: 'tax-7-5', name: 'VAT 7.5', percentage: 7.5 },
  ];
  const position = () => buildReviewModel(loadedInvoice(), DEFINITIONS).positions[0];

  it('replaces the unmatched read of a line with a newly picked tax of the same percentage', () => {
    const next = setPositionTaxes(position(), ['tax-21', 'tax-7-5'], catalog, () => 'ptx-new');

    expect(next.taxes.map(({ id, taxId }) => [id, taxId])).toEqual([
      ['ptx-1', 'tax-21'],
      ['ptx-new', 'tax-7-5'],
    ]);
  });

  it('keeps the unmatched read when the picked tax has another percentage', () => {
    const next = setPositionTaxes(position(), ['tax-21', 'tax-4'], catalog, () => 'ptx-new');

    expect(next.taxes.some(({ id }) => id === 'ptx-u')).toBe(true);
  });

  it('keeps the stored row of a tax that stays, adds a new row for a new tax and drops a deselected one', () => {
    const next = setPositionTaxes(position(), ['tax-4'], catalog, () => 'ptx-new');

    expect(
      next.taxes.map(({ id, taxId, label, percentage }) => [id, taxId, label, percentage]),
    ).toEqual([
      ['ptx-u', null, 'Unmatched', 7.5],
      ['ptx-new', 'tax-4', 'VAT 4', 4],
    ]);
  });

  it('keeps the row id of a tax that is still selected, so the backend updates instead of recreating it', () => {
    const next = setPositionTaxes(position(), ['tax-21', 'tax-4'], catalog, () => 'ptx-new');

    expect(next.taxes.map(({ id, taxId }) => [id, taxId])).toEqual([
      ['ptx-1', 'tax-21'],
      ['ptx-u', null],
      ['ptx-new', 'tax-4'],
    ]);
  });
});

describe('removeUnmatchedTax', () => {
  it('removes only the unmatched row asked for', () => {
    const position = buildReviewModel(loadedInvoice(), DEFINITIONS).positions[0];

    const next = removeUnmatchedTax(position, 'ptx-u');

    expect(next.taxes.map(({ id }) => id)).toEqual(['ptx-1']);
  });
});

describe('reconcileBreakdowns', () => {
  const preview = (keys: [string, number][]): PurchaseInvoiceReviewPreview =>
    ({
      ...PREVIEW,
      taxBreakdowns: keys.map(([key, amount]) => ({
        key,
        taxId: key,
        label: key,
        percentage: 21,
        base: 100,
        amount,
      })),
    }) as unknown as PurchaseInvoiceReviewPreview;

  it('adds a row for a tax the lines now carry with no typed amount, and drops the row of a tax they no longer carry', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    const next = reconcileBreakdowns(
      model,
      preview([
        ['tax-21', 21],
        ['tax-4', 4],
      ]),
    );

    expect(next.taxBreakdowns.map(({ key, amount }) => [key, amount])).toEqual([
      ['tax-21', 21],
      ['tax-4', 4],
    ]);
  });

  it('seeds a row without a typed amount from the preview in manual mode, so the input starts from what is shown', () => {
    const model = buildReviewModel(loadedInvoice({ hasManualTaxAmounts: true }), DEFINITIONS);

    const next = reconcileBreakdowns(
      model,
      preview([
        ['tax-21', 21],
        ['tax-4', 4.2],
      ]),
    );

    expect(next.taxBreakdowns.map(({ key, amount }) => [key, amount])).toEqual([
      ['tax-21', 21],
      ['tax-4', 4.2],
    ]);
  });

  it('keeps an amount the reviewer typed even when the preview derives another one', () => {
    const model = buildReviewModel(loadedInvoice({ hasManualTaxAmounts: true }), DEFINITIONS);

    const next = reconcileBreakdowns(model, preview([['tax-21', 99]]));

    expect(next.taxBreakdowns.find(({ key }) => key === 'tax-21')?.amount).toBe(21);
  });

  it('with manual amounts off every row follows the calculated amount, dropping what was typed', () => {
    const model = {
      ...buildReviewModel(loadedInvoice({ hasManualTaxAmounts: false }), DEFINITIONS),
    };
    model.taxBreakdowns = model.taxBreakdowns.map((row) =>
      row.key === 'tax-21' ? { ...row, amount: 99 } : row,
    );

    const next = reconcileBreakdowns(model, preview([['tax-21', 21]]));

    expect(next.taxBreakdowns.map(({ key, amount }) => [key, amount])).toEqual([['tax-21', 21]]);
  });

  it('makes the row of a pass-through tax follow the derived amount even in manual mode', () => {
    const model = buildReviewModel(loadedInvoice({ hasManualTaxAmounts: true }), DEFINITIONS);

    const next = reconcileBreakdowns(
      model,
      preview([
        ['tax-21', 99],
        ['tax-4', 100],
      ]),
      new Set(['tax-21']),
    );

    expect(next.taxBreakdowns.map(({ key, amount }) => [key, amount])).toEqual([
      ['tax-21', 99],
      ['tax-4', 100],
    ]);
  });

  it('returns the very same model when no row changed, so it cannot trigger another preview', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    expect(
      reconcileBreakdowns(
        model,
        preview([
          ['tax-21', 21],
          ['UNMATCHED:7.5', 7.5],
        ]),
      ),
    ).toBe(model);
  });
});

describe('viewFromModel with warnings', () => {
  it('carries the warnings it is given on the stored figures and still lists no unassigned read row', () => {
    const view = viewFromModel(
      buildReviewModel(loadedInvoice(), DEFINITIONS),
      undefined,
      groupReviewWarnings(PREVIEW.warnings),
    );

    expect(view.warnings.invoice).toHaveLength(1);
    expect(view.warnings.positionTaxes['ptx-1']).toHaveLength(2);
    expect(view).toMatchObject({ subtotal: 150, taxAmount: 26, totalAmount: 176 });
    expect(view.unassignedReadTaxBreakdowns).toEqual([]);
  });
});

describe('viewFromModel with verdicts', () => {
  it('carries the verdicts it is given until a preview replaces them', () => {
    const tins = {
      supplierTin: { verdict: 'MISMATCH', readTin: 'R', masterTin: 'M' },
      legalEntityTin: null,
    } as Parameters<typeof viewFromModel>[1];

    const view = viewFromModel(buildReviewModel(loadedInvoice(), DEFINITIONS), tins);

    expect(view.supplierTin).toEqual({ verdict: 'MISMATCH', readTin: 'R', masterTin: 'M' });
    expect(view.legalEntityTin).toBeNull();
  });
});

describe('isInvoiceEditable', () => {
  const inCategory = (code: string | null) =>
    loadedInvoice({
      state: { category: code ? { code } : null },
    } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);

  it.each(['REVIEW', 'ERROR'])('is editable in the %s category', (code) => {
    expect(isInvoiceEditable(inCategory(code))).toBe(true);
  });

  it.each(['ENTRY', 'WAITING', 'READY_TO_SEND', 'SENT', 'ARCHIVED', null])(
    'is locked in the %s category',
    (code) => {
      expect(isInvoiceEditable(inCategory(code))).toBe(false);
    },
  );

  it('is locked without an invoice', () => {
    expect(isInvoiceEditable(null)).toBe(false);
  });
});

describe('flowActionsOf', () => {
  const invoiceWith = (
    stateCode: string | null,
    issues: string[] = [],
    businessPartnerId: string | null = 'bp-1',
  ) =>
    loadedInvoice({
      state: stateCode ? { code: stateCode } : null,
      issues,
      businessPartnerId,
    } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);

  /** The actions the buttons show: the available ones, in button order. */
  const offered = (invoice: BusinessPartnerPortalPurchaseInvoiceHeader | null) =>
    flowActionsOf(invoice)
      .filter(({ available }) => available)
      .map(({ action }) => action);

  it('returns every action in button order with its missing conditions', () => {
    expect(flowActionsOf(invoiceWith('IN_REVIEW'))).toEqual([
      { action: 'REPROCESS', available: true, missingConditions: [] },
      { action: 'ACCEPT_DUPLICATE', available: false, missingConditions: ['ISSUE_DUPLICATED'] },
      {
        action: 'ACCEPT_REVIEW',
        available: false,
        missingConditions: ['ISSUE_DOUBTFUL_DOCUMENT'],
      },
      { action: 'RELEASE_HOLD', available: false, missingConditions: ['STATE_BLOCKED'] },
    ]);
  });

  it('names every condition an in-review invoice with DUPLICATED meets', () => {
    const [reprocess, acceptDuplicate] = flowActionsOf(invoiceWith('IN_REVIEW', ['DUPLICATED']));

    expect(reprocess).toEqual({ action: 'REPROCESS', available: true, missingConditions: [] });
    expect(acceptDuplicate).toEqual({
      action: 'ACCEPT_DUPLICATE',
      available: true,
      missingConditions: [],
    });
  });

  it('names the missing supplier as the only condition of a doubtful invoice without one', () => {
    const acceptReview = flowActionsOf(invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT'], null)).find(
      ({ action }) => action === 'ACCEPT_REVIEW',
    );

    expect(acceptReview).toEqual({
      action: 'ACCEPT_REVIEW',
      available: false,
      missingConditions: ['SUPPLIER_ASSIGNED'],
    });
  });

  it('names EXTRACTION_FAILED as what blocks Accept review', () => {
    const acceptReview = flowActionsOf(
      invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT', 'EXTRACTION_FAILED']),
    ).find(({ action }) => action === 'ACCEPT_REVIEW');

    expect(acceptReview?.missingConditions).toEqual(['NO_EXTRACTION_FAILED']);
  });

  it('names the state as the missing condition outside review', () => {
    const states = (code: string | null) =>
      Object.fromEntries(
        flowActionsOf(invoiceWith(code)).map(({ action, missingConditions }) => [
          action,
          missingConditions,
        ]),
      );

    expect(states('ERROR')['REPROCESS']).toEqual([]);
    expect(states('ERROR')['ACCEPT_DUPLICATE']).toEqual(['STATE_IN_REVIEW', 'ISSUE_DUPLICATED']);
    expect(states('BLOCKED')['RELEASE_HOLD']).toEqual([]);
    expect(states('SENT')['REPROCESS']).toEqual(['STATE_IN_REVIEW_OR_ERROR']);
    expect(states(null)['RELEASE_HOLD']).toEqual(['STATE_BLOCKED']);
  });

  it('returns every action unavailable for no invoice', () => {
    const actions = flowActionsOf(null);

    expect(actions.map(({ action }) => action)).toEqual([
      'REPROCESS',
      'ACCEPT_DUPLICATE',
      'ACCEPT_REVIEW',
      'RELEASE_HOLD',
    ]);
    expect(actions.every(({ available }) => !available)).toBe(true);
  });

  it('offers Reprocess alone to an invoice in review without a duplicate', () => {
    expect(offered(invoiceWith('IN_REVIEW', ['EXTENDING_FAILED', 'TAX_ERROR']))).toEqual([
      'REPROCESS',
    ]);
    expect(offered(invoiceWith('IN_REVIEW'))).toEqual(['REPROCESS']);
  });

  it('offers Reprocess and Accept duplicate to an invoice in review holding DUPLICATED', () => {
    expect(offered(invoiceWith('IN_REVIEW', ['TAX_ERROR', 'DUPLICATED']))).toEqual([
      'REPROCESS',
      'ACCEPT_DUPLICATE',
    ]);
  });

  describe('Accept review', () => {
    it('is offered to an invoice in review that holds DOUBTFUL_DOCUMENT, has no EXTRACTION_FAILED and has a supplier', () => {
      expect(offered(invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT']))).toEqual([
        'REPROCESS',
        'ACCEPT_REVIEW',
      ]);
      expect(offered(invoiceWith('IN_REVIEW', ['TAX_ERROR', 'DOUBTFUL_DOCUMENT']))).toEqual([
        'REPROCESS',
        'ACCEPT_REVIEW',
      ]);
    });

    it('comes after Accept duplicate when the invoice holds both DUPLICATED and DOUBTFUL_DOCUMENT', () => {
      expect(offered(invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT', 'DUPLICATED']))).toEqual([
        'REPROCESS',
        'ACCEPT_DUPLICATE',
        'ACCEPT_REVIEW',
      ]);
    });

    it('is not offered without DOUBTFUL_DOCUMENT', () => {
      expect(offered(invoiceWith('IN_REVIEW', ['TAX_ERROR']))).toEqual(['REPROCESS']);
    });

    it('is not offered when the invoice holds EXTRACTION_FAILED', () => {
      expect(offered(invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT', 'EXTRACTION_FAILED']))).toEqual(
        ['REPROCESS'],
      );
    });

    it('is not offered without a supplier', () => {
      expect(offered(invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT'], null))).toEqual(['REPROCESS']);
    });

    // The three outcomes of the identification that leave the invoice without a supplier.
    it.each(['SEVERAL_SUPPLIERS', 'WITHOUT_SUPPLIER', 'SUPPLIER_TIN_MISMATCH'])(
      'is not offered to a doubtful invoice left by %s without a supplier',
      (issue) => {
        expect(offered(invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT', issue], null))).toEqual([
          'REPROCESS',
        ]);
      },
    );

    it.each(['ERROR', 'BLOCKED', 'RECEIVED', 'EXTRACTED', 'PROCESSING', 'SENT'])(
      'is not offered in %s with every other condition met',
      (code) => {
        expect(offered(invoiceWith(code, ['DOUBTFUL_DOCUMENT']))).not.toContain('ACCEPT_REVIEW');
      },
    );
  });

  it('offers Reprocess alone to an invoice in error, even if it holds DUPLICATED', () => {
    expect(offered(invoiceWith('ERROR', ['TIMEOUT']))).toEqual(['REPROCESS']);
    expect(offered(invoiceWith('ERROR', ['DUPLICATED']))).toEqual(['REPROCESS']);
  });

  it('offers Release hold alone to a blocked invoice', () => {
    expect(offered(invoiceWith('BLOCKED', ['HELD']))).toEqual(['RELEASE_HOLD']);
    expect(offered(invoiceWith('BLOCKED', ['DUPLICATED']))).toEqual(['RELEASE_HOLD']);
  });

  it.each(['RECEIVED', 'EXTENDING', 'EXTRACTED', 'PROCESSING', 'APPROVED', 'SENT', 'ARCHIVED'])(
    'offers nothing in %s',
    (code) => {
      expect(offered(invoiceWith(code, ['DUPLICATED', 'HELD']))).toEqual([]);
    },
  );

  it('offers nothing without a state or an invoice', () => {
    expect(offered(invoiceWith(null))).toEqual([]);
    expect(offered(null)).toEqual([]);
  });
});

describe('option builders', () => {
  it('labels a supplier with its tenant name and tax id, since the name lives in the tenant', () => {
    expect(
      supplierOptionOf({
        id: 'bp-1',
        externalId: 'S-100',
        tin: 'B123',
        tenant: { name: 'IONOS SE' },
      }),
    ).toEqual({ value: 'bp-1', label: 'IONOS SE · B123' });
    expect(supplierOptionOf({ id: 'bp-2', externalId: 'S-200', tin: 'B222' }).label).toBe('B222');
    expect(
      supplierOptionOf({ id: 'bp-3', externalId: 'S-300', tin: null, tenant: { name: 'ACME' } })
        .label,
    ).toBe('ACME');
    expect(supplierOptionOf({ id: 'bp-4', externalId: 'S-400', tin: null }).label).toBe('S-400');
  });

  it('labels a legal entity with its legal name and its tax id, like a supplier', () => {
    expect(
      legalEntityOptionOf({ id: 'le-1', name: 'Acme', legalName: 'Acme SL', tin: 'A84523505' }),
    ).toEqual({ value: 'le-1', label: 'Acme SL · A84523505' });
    expect(
      legalEntityOptionOf({ id: 'le-2', name: 'Globex', legalName: null, tin: 'B1' }).label,
    ).toBe('Globex · B1');
    expect(
      legalEntityOptionOf({ id: 'le-3', name: 'Initech', legalName: 'Initech SA', tin: null })
        .label,
    ).toBe('Initech SA');
  });

  it('labels a tax with its catalog name only and carries its group name', () => {
    expect(
      taxOptionOf({
        id: 'tax-21',
        name: 'ES — VAT 21% (purchases)',
        percentage: 21,
        taxGroup: { rowId: 1, name: 'VAT' },
      }),
    ).toEqual({ value: 'tax-21', label: 'ES — VAT 21% (purchases)', group: 'VAT' });
  });

  it('orders the groups by the creation order of the tax group, then the options by percentage, then name', () => {
    const vat = { rowId: 1, name: 'VAT' };
    const withholdings = { rowId: 4, name: 'Withholdings' };
    const catalog = [
      { id: 'irpf-15', name: 'IRPF 15%', percentage: 15, taxGroup: withholdings },
      { id: 'vat-21', name: 'VAT 21%', percentage: 21, taxGroup: vat },
      { id: 'irpf-1b', name: 'IRPF B', percentage: 1, taxGroup: withholdings },
      { id: 'vat-4', name: 'VAT 4%', percentage: 4, taxGroup: vat },
      { id: 'irpf-1a', name: 'IRPF A', percentage: 1, taxGroup: withholdings },
      { id: 'vat-10', name: 'VAT 10%', percentage: 10, taxGroup: vat },
    ];

    expect(taxOptionsOf(catalog).map(({ value, group }) => [group, value])).toEqual([
      ['VAT', 'vat-4'],
      ['VAT', 'vat-10'],
      ['VAT', 'vat-21'],
      ['Withholdings', 'irpf-1a'],
      ['Withholdings', 'irpf-1b'],
      ['Withholdings', 'irpf-15'],
    ]);
  });

  it('puts a group created later after the seeded ones, whatever its name', () => {
    const catalog = [
      { id: 'a', name: 'A', percentage: 1, taxGroup: { rowId: 9, name: 'Aaa late group' } },
      { id: 'z', name: 'Z', percentage: 1, taxGroup: { rowId: 1, name: 'Zzz seeded group' } },
    ];

    expect(taxOptionsOf(catalog).map(({ group }) => group)).toEqual([
      'Zzz seeded group',
      'Aaa late group',
    ]);
  });
});

describe('formatAmount', () => {
  it('writes an amount the way the back office reads it: two decimals, Spanish separators', () => {
    expect(formatAmount(1234567.5)).toBe('1.234.567,50');
    expect(formatAmount(0)).toBe('0,00');
    expect(formatAmount(21)).toBe('21,00');
  });

  it('writes nothing for an amount that is not there', () => {
    expect(formatAmount(null)).toBe('');
    expect(formatAmount(undefined)).toBe('');
  });
});

describe('describeDoubtOperation', () => {
  it.each([
    ['subtract', ['191.21', '21.34'], 169.87, '191,21 − 21,34 = 169,87'],
    ['subtract', ['191.21', '30', '21.34'], 139.87, '191,21 − 30,00 − 21,34 = 139,87'],
    ['add', ['169.87', '30'], 199.87, '169,87 + 30,00 = 199,87'],
  ])(
    'writes %s over %j as the operation the reviewer checks',
    (operator, operands, result, text) => {
      expect(describeDoubtOperation(operator, operands, result)).toBe(text);
    },
  );

  it('writes the operand and the result of a none, even when the operand equals the result', () => {
    expect(describeDoubtOperation('none', ['289'], 290)).toBe('289,00 = 290,00');
    expect(describeDoubtOperation('none', ['35.67'], 35.67)).toBe('35,67 = 35,67');
  });

  it('writes every operand and the result of a none with another number of operands', () => {
    expect(describeDoubtOperation('none', ['261', '1'], 261)).toBe('261,00 1,00 = 261,00');
    expect(describeDoubtOperation('none', [], 6)).toBe('= 6,00');
  });

  it('keeps an operand that is not a number as written, instead of NaN', () => {
    expect(describeDoubtOperation('add', ['1.5', 'x'], 2)).toBe('1,50 + x = 2,00');
  });

  it.each([
    ['an add with no operand', 'add', []],
    ['an operator it does not know', 'multiply', ['2', '3']],
  ])('writes nothing for %s', (_label, operator, operands) => {
    expect(describeDoubtOperation(operator, operands, 6)).toBe('');
  });
});

describe('review warning and breakdown texts', () => {
  /** Echoes the key and its params so a wrong key or a wrong figure fails the assertion. */
  const translate = (key: string, params?: Record<string, unknown>): string =>
    params ? `${key}|${JSON.stringify(params)}` : key;
  const warning = (code: string, detail?: unknown) =>
    ({ code, detail }) as unknown as PurchaseInvoiceReviewWarning;

  describe('reviewWarningText', () => {
    it('writes the expected and read amounts of TAX_AMOUNT_MISMATCH as the screen shows them', () => {
      expect(
        reviewWarningText(
          warning('TAX_AMOUNT_MISMATCH', { expectedAmount: 1234.5, readAmount: 20 }),
          translate,
        ),
      ).toBe(
        'business-partner-portal.purchase-invoice-header.RowAmountMismatch|{"expected":"1.234,50","read":"20,00"}',
      );
    });

    it('writes the expected and read totals of TOTAL_AMOUNT_MISMATCH', () => {
      expect(
        reviewWarningText(
          warning('TOTAL_AMOUNT_MISMATCH', { expectedAmount: 100, readAmount: 99 }),
          translate,
        ),
      ).toBe(
        'business-partner-portal.purchase-invoice-header.TotalMismatch|{"expected":"100,00","read":"99,00"}',
      );
    });

    it('falls back to the unmatched tax text for any other warning', () => {
      expect(reviewWarningText(warning('TAX_UNMATCHED'), translate)).toBe(
        'business-partner-portal.purchase-invoice-header.TaxUnmatched',
      );
    });
  });

  describe('lineTaxText', () => {
    const taxNames = { 'tax-1': 'IVA' };

    it('writes the catalog name when the tax has one, then the percentage', () => {
      expect(lineTaxText({ taxId: 'tax-1', label: 'stored', percentage: 21 }, taxNames)).toBe(
        'IVA 21%',
      );
    });

    it('falls back to the stored label, then to the percentage alone', () => {
      expect(lineTaxText({ taxId: null, label: 'IGIC', percentage: 7 }, taxNames)).toBe('IGIC 7%');
      expect(lineTaxText({ taxId: 'tax-9', label: null, percentage: 4 }, taxNames)).toBe('4%');
      expect(lineTaxText({ taxId: null, label: null, percentage: null }, taxNames)).toBe('');
    });
  });

  describe('breakdownTaxText', () => {
    const taxNames = { 'tax-1': 'IVA 21%' };

    it('prefers the catalog name', () => {
      expect(
        breakdownTaxText({ taxId: 'tax-1', label: 'IVA', percentage: 21 }, taxNames, translate),
      ).toBe('IVA 21%');
    });

    it('writes what the document read when the row has no catalog tax', () => {
      expect(
        breakdownTaxText({ taxId: null, label: 'IVA', percentage: 10 }, taxNames, translate),
      ).toBe('IVA 10%');
      expect(breakdownTaxText({ taxId: 'tax-9', percentage: 4 }, taxNames, translate)).toBe('4%');
    });

    it('writes the placeholder when nothing identifies the row', () => {
      expect(breakdownTaxText({ taxId: null }, taxNames, translate)).toBe(
        'business-partner-portal.purchase-invoice-header.UnidentifiedTax',
      );
    });
  });
});

describe('selectBillingAddress', () => {
  const address = (rowId: number, countryId: string, isPrimary: boolean) =>
    ({ rowId, countryId, isPrimary }) as never;

  it('returns null when the supplier has no billing address', () => {
    expect(selectBillingAddress([])).toBeNull();
  });

  it('takes the primary one, even when it is not the first by row id', () => {
    const rows = [address(1, 'country-es', false), address(2, 'country-it', true)];

    expect(selectBillingAddress(rows)?.countryId).toBe('country-it');
  });

  it('takes the first one when none is primary', () => {
    const rows = [address(1, 'country-it', false), address(2, 'country-es', false)];

    expect(selectBillingAddress(rows)?.countryId).toBe('country-it');
  });
});

describe('fieldLabelKey', () => {
  it('capitalizes the field code into its translation key', () => {
    expect(fieldLabelKey('totalAmount')).toBe(
      'business-partner-portal.purchase-invoice-header.TotalAmount',
    );
  });
});

describe('lineTaxWarningCauseText and ambiguous warning text', () => {
  const translate = (key: string, params?: Record<string, unknown>) =>
    params ? `${key}|${JSON.stringify(params)}` : key;
  const P = 'business-partner-portal.purchase-invoice-header.';

  it('writes a per-code summary text without per-line figures', () => {
    expect(lineTaxWarningCauseText('TAX_UNMATCHED', translate)).toBe(`${P}TaxUnmatched`);
    expect(lineTaxWarningCauseText('TAX_AMOUNT_MISMATCH', translate)).toBe(
      `${P}TaxAmountMismatchCause`,
    );
    expect(lineTaxWarningCauseText('TAX_AMBIGUOUS', translate)).toBe(`${P}TaxAmbiguous`);
  });

  it('does not describe an ambiguous tax as missing from the catalog in its tooltip', () => {
    const warning = {
      code: 'TAX_AMBIGUOUS',
      rowKind: 'POSITION_TAX',
      rowId: 't1',
      detail: { rowKind: 'POSITION_TAX', rowId: 't1', percentage: 7, sent: {} },
    } as unknown as PurchaseInvoiceReviewWarning;

    expect(reviewWarningText(warning, translate)).toBe(`${P}TaxAmbiguous`);
  });
});

describe('reconcilePositionAmounts', () => {
  const previewOf = (
    ...positions: {
      id: string;
      positionTotal: number;
      discountPercent: number;
      discountAmount: number;
    }[]
  ) => ({ ...PREVIEW, positions }) as unknown as PurchaseInvoiceReviewPreview;

  it('writes the derived line amount and the discount figure the person did not write', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const edited = {
      ...model,
      positions: model.positions.map((position) =>
        position.id === 'pos-2'
          ? { ...position, discountSource: 'amount' as const, discountAmount: 5 }
          : { ...position, discountPercent: 10 },
      ),
    };

    const next = reconcilePositionAmounts(
      edited,
      previewOf(
        { id: 'pos-1', positionTotal: 90, discountPercent: 10, discountAmount: 10 },
        { id: 'pos-2', positionTotal: 45, discountPercent: 10, discountAmount: 5 },
      ),
    );

    // Percent is the source of pos-1: its percent stays, the amount is derived.
    expect(next.positions[0]).toMatchObject({
      positionTotal: 90,
      discountPercent: 10,
      discountAmount: 10,
    });
    // Amount is the source of pos-2: its amount stays, the percent is derived.
    expect(next.positions[1]).toMatchObject({
      positionTotal: 45,
      discountPercent: 10,
      discountAmount: 5,
    });
  });

  it('never overwrites the figure the person wrote', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);
    const typed = {
      ...model,
      positions: model.positions.map((position) =>
        position.id === 'pos-1' ? { ...position, discountPercent: 12.345 } : position,
      ),
    };

    const next = reconcilePositionAmounts(
      typed,
      previewOf({
        id: 'pos-1',
        positionTotal: 87.66,
        discountPercent: 12.35,
        discountAmount: 12.34,
      }),
    );

    expect(next.positions[0].discountPercent).toBe(12.345);
    expect(next.positions[0].discountAmount).toBe(12.34);
  });

  it('returns the same model when nothing changes, so the preview it triggers cannot trigger another', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    const next = reconcilePositionAmounts(
      model,
      previewOf(
        { id: 'pos-1', positionTotal: 100, discountPercent: 0, discountAmount: 0 },
        { id: 'pos-2', positionTotal: 50, discountPercent: 0, discountAmount: 0 },
      ),
    );

    expect(next).toBe(model);
  });

  it('keeps a line the preview omits', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    const next = reconcilePositionAmounts(model, previewOf());

    expect(next).toBe(model);
  });
});

describe('detectLineColumns', () => {
  const line = (overrides: Record<string, unknown> = {}) =>
    ({
      quantity: 1,
      unitPrice: 10,
      discountPercent: 0,
      discountAmount: 0,
      ...overrides,
    }) as Parameters<typeof detectLineColumns>[0][number];

  it('shows neither group when every line has quantity 1 and no discount', () => {
    expect(detectLineColumns([line(), line()])).toEqual({ quantityPrice: false, discount: false });
  });

  it('shows the quantity and unit price columns when a line has a quantity other than 1', () => {
    expect(detectLineColumns([line(), line({ quantity: 2 })])).toEqual({
      quantityPrice: true,
      discount: false,
    });
  });

  it('shows both groups when a line has a discount percent', () => {
    expect(detectLineColumns([line({ discountPercent: 5 })])).toEqual({
      quantityPrice: true,
      discount: true,
    });
  });

  it('shows both groups when a line has a discount amount only', () => {
    expect(detectLineColumns([line({ discountAmount: 3 })])).toEqual({
      quantityPrice: true,
      discount: true,
    });
  });

  it('treats an emptied discount input as no discount', () => {
    expect(detectLineColumns([line({ discountPercent: null, discountAmount: null })])).toEqual({
      quantityPrice: false,
      discount: false,
    });
  });
});
