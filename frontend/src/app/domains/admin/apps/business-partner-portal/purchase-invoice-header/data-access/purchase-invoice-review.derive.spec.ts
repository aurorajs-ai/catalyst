import { type CustomFieldCaptureDefinition } from '@aurora';
import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { describe, expect, it } from 'vitest';
import {
  buildReviewModel,
  groupReviewWarnings,
  mergePreviewIntoView,
  selectLegalEntity,
  selectSupplier,
  toPreviewPayload,
  toSavePayload,
  viewFromModel,
  type PurchaseInvoiceReviewPreview,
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
      productCode: 'P-1',
    });
    expect(model.positions[0].taxes.map(({ id, taxId }) => [id, taxId])).toEqual([
      ['ptx-1', 'tax-21'],
      ['ptx-u', null],
    ]);
  });

  it('copies the header fields and starts with no selection flag', () => {
    const model = buildReviewModel(loadedInvoice(), DEFINITIONS);

    expect(model).toMatchObject({
      id: 'inv-1',
      legalEntityId: 'le-1',
      businessPartnerId: 'bp-1',
      supplierInvoiceNumber: 'SI-1',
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

  it('carries no amount but the line total, and only id and taxId per line tax', () => {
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
    expect(payload.positions[0].positionTotal).toBe(100);
    expect(payload.positions[0].taxes).toEqual([
      { id: 'ptx-1', taxId: 'tax-21' },
      { id: 'ptx-u', taxId: null },
    ]);
    expect(payload.taxBreakdownAmounts).toEqual([]);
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
      notes: '',
    };

    expect(toSavePayload(model, DEFINITIONS)).toMatchObject({
      supplierInvoiceNumber: null,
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
          positionTotal: 100,
          taxes: [
            { id: 'ptx-1', taxId: 'tax-21' },
            { id: 'ptx-u', taxId: null },
          ],
        },
        { id: 'pos-2', positionTotal: 50, taxes: [{ id: 'ptx-2', taxId: 'tax-10' }] },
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
  subtotal: 100,
  taxAmount: 21,
  expectedTotalAmount: 121,
  totalAmount: 130,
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
  legalEntityTin: { verdict: 'NO_VERDICT', readTin: null },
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
      expectedTotalAmount: 121,
      totalAmount: 130,
      supplierTin: { verdict: 'MISMATCH', readTin: 'READ-1', masterTin: 'MASTER-1' },
    });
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
    expect(view.expectedTotalAmount).toBe(176);
    expect(view.warnings).toEqual({ positionTaxes: {}, breakdowns: {}, invoice: [] });
    expect(view.taxBreakdowns.map(({ key }) => key)).toEqual(['tax-21', 'UNMATCHED:7.5']);
  });
});
