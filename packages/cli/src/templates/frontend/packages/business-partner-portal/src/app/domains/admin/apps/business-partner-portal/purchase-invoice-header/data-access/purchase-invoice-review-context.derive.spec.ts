import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { describe, expect, it } from 'vitest';
import {
  reviewScreenActions,
  reviewScreenActionsOf,
  reviewScreenFacts,
  reviewScreenIssues,
  reviewScreenRows,
  reviewScreenStatus,
  type ReviewFactsSource,
  type ReviewRowsSource,
} from './purchase-invoice-review-context.derive';
import {
  type PurchaseInvoiceReviewView,
  type PurchaseInvoiceReviewWarning,
  type ReviewPositionModel,
} from './purchase-invoice-review.derive';

const KEY = 'business-partner-portal.purchase-invoice-header';

/** Echoes the key and its params so a wrong key or figure fails the assertion. */
const translate = (key: string, params?: Record<string, unknown>): string =>
  params ? `${key}|${JSON.stringify(params)}` : key;

function invoiceWith(
  stateCode: string | null,
  issues: string[] = [],
  businessPartnerId: string | null = 'bp-1',
  category = 'REVIEW',
): BusinessPartnerPortalPurchaseInvoiceHeader {
  return {
    id: 'inv-1',
    invoiceNumber: 'INV-0001',
    businessPartnerId,
    issues,
    state: stateCode
      ? {
          code: stateCode,
          category: { code: category },
          nameI18n: { es: 'En revisión', en: 'In review' },
          translatedLocales: ['es', 'en'],
        }
      : null,
    erpStatus: null,
  } as unknown as BusinessPartnerPortalPurchaseInvoiceHeader;
}

const byAction = (states: { action: string }[], action: string) =>
  states.find((state) => state.action === action);

describe('reviewScreenActionsOf', () => {
  it('offers Modify and Reprocess and explains the missing supplier of Accept review', () => {
    const actions = reviewScreenActionsOf(
      invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT'], null),
      'view',
    );

    expect(actions.map(({ action }) => action)).toEqual([
      'MODIFY',
      'REPROCESS',
      'ACCEPT_DUPLICATE',
      'ACCEPT_REVIEW',
      'RELEASE_HOLD',
      'SAVE',
      'CANCEL',
    ]);
    expect(byAction(actions, 'MODIFY')).toMatchObject({ available: true, missingConditions: [] });
    expect(byAction(actions, 'REPROCESS')).toMatchObject({ available: true });
    expect(byAction(actions, 'ACCEPT_REVIEW')).toEqual({
      action: 'ACCEPT_REVIEW',
      available: false,
      missingConditions: ['SUPPLIER_ASSIGNED'],
    });
    expect(byAction(actions, 'SAVE')).toEqual({
      action: 'SAVE',
      available: false,
      missingConditions: ['EDIT_MODE'],
    });
    expect(byAction(actions, 'CANCEL')).toMatchObject({
      available: false,
      missingConditions: ['EDIT_MODE'],
    });
  });

  it('offers Save and Cancel in edit mode and hides Modify and every flow action', () => {
    const actions = reviewScreenActionsOf(invoiceWith('IN_REVIEW', ['DUPLICATED']), 'edit');

    expect(byAction(actions, 'SAVE')).toMatchObject({ available: true, missingConditions: [] });
    expect(byAction(actions, 'CANCEL')).toMatchObject({ available: true });
    // Reprocess is available by state, yet hidden while editing: VIEW_MODE leads the list.
    expect(byAction(actions, 'REPROCESS')).toEqual({
      action: 'REPROCESS',
      available: false,
      missingConditions: ['VIEW_MODE'],
    });
    expect(byAction(actions, 'ACCEPT_DUPLICATE')).toMatchObject({
      available: false,
      missingConditions: ['VIEW_MODE'],
    });
    expect(byAction(actions, 'MODIFY')).toEqual({
      action: 'MODIFY',
      available: false,
      missingConditions: ['VIEW_MODE'],
    });
  });

  it('names STATE_EDITABLE when the state is not editable', () => {
    const actions = reviewScreenActionsOf(invoiceWith('SENT', [], 'bp-1', 'SENT'), 'view');

    expect(byAction(actions, 'MODIFY')).toEqual({
      action: 'MODIFY',
      available: false,
      missingConditions: ['STATE_EDITABLE'],
    });
  });

  it('keeps the flow conditions next to VIEW_MODE in edit mode', () => {
    const actions = reviewScreenActionsOf(invoiceWith('SENT', [], 'bp-1', 'SENT'), 'edit');

    expect(byAction(actions, 'REPROCESS')).toMatchObject({
      missingConditions: ['VIEW_MODE', 'STATE_IN_REVIEW_OR_ERROR'],
    });
  });
});

describe('reviewScreenStatus', () => {
  it('writes the state name in the active language, as the badge does', () => {
    expect(reviewScreenStatus(invoiceWith('IN_REVIEW'), 'es')).toEqual({ label: 'En revisión' });
    expect(reviewScreenStatus(invoiceWith('IN_REVIEW'), 'en')).toEqual({ label: 'In review' });
  });

  it('is null without an invoice or a state', () => {
    expect(reviewScreenStatus(null, 'es')).toBeNull();
    expect(reviewScreenStatus(invoiceWith(null), 'es')).toBeNull();
  });
});

describe('reviewScreenIssues', () => {
  it('translates each issue with the key of the badges', () => {
    expect(
      reviewScreenIssues(invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT', 'DUPLICATED']), translate),
    ).toEqual([`${KEY}.Issues.DOUBTFUL_DOCUMENT`, `${KEY}.Issues.DUPLICATED`]);
  });

  it('is empty for an invoice without issues and null without an invoice', () => {
    expect(reviewScreenIssues(invoiceWith('IN_REVIEW'), translate)).toEqual([]);
    expect(reviewScreenIssues(null, translate)).toBeNull();
  });
});

describe('reviewScreenActions', () => {
  it('translates the labels and the condition names', () => {
    const actions = reviewScreenActions(
      invoiceWith('IN_REVIEW', ['DOUBTFUL_DOCUMENT'], null),
      'view',
      translate,
    );

    expect(actions?.map(({ label }) => label)).toEqual([
      `${KEY}.Modify`,
      `${KEY}.Reprocess`,
      `${KEY}.AcceptDuplicate`,
      `${KEY}.AcceptReview`,
      `${KEY}.ReleaseHold`,
      'Save',
      'Cancel',
    ]);
    expect(actions?.[3]).toEqual({
      label: `${KEY}.AcceptReview`,
      available: false,
      missingConditions: [`${KEY}.ScreenCondition.SUPPLIER_ASSIGNED`],
    });
    expect(actions?.[1]).toMatchObject({ available: true, missingConditions: [] });
  });

  it('is null without an invoice', () => {
    expect(reviewScreenActions(null, 'view', translate)).toBeNull();
  });
});

const view = (overrides: Partial<PurchaseInvoiceReviewView> = {}): PurchaseInvoiceReviewView => ({
  positions: [],
  taxBreakdowns: [],
  unassignedReadTaxBreakdowns: [],
  subtotal: 1000,
  taxAmount: 210,
  totalAmount: 1210,
  warnings: { positionTaxes: {}, breakdowns: {}, invoice: [] },
  supplierTin: null,
  legalEntityTin: null,
  ...overrides,
});

const warning = (code: string, detail?: unknown) =>
  ({ code, detail }) as unknown as PurchaseInvoiceReviewWarning;

describe('reviewScreenFacts', () => {
  const source = (overrides: Partial<ReviewFactsSource> = {}): ReviewFactsSource => ({
    invoice: invoiceWith('IN_REVIEW'),
    model: {
      supplierInvoiceNumber: 'SI-77',
      invoiceDate: '2026-09-01T00:00:00.000Z',
      dueDate: null,
    },
    labels: { supplier: 'ACME · B123', legalEntity: 'Aurora SL' },
    view: view(),
    doubtReasons: [],
    ...overrides,
  });

  it('writes the header values and the totals as the screen shows them', () => {
    const facts = reviewScreenFacts(source(), 'es', translate);

    expect(facts).toEqual([
      { label: `${KEY}.InvoiceNumber`, value: 'INV-0001' },
      { label: `${KEY}.Supplier`, value: 'ACME · B123' },
      { label: `${KEY}.LegalEntityId`, value: 'Aurora SL' },
      { label: `${KEY}.SupplierInvoiceNumber`, value: 'SI-77' },
      { label: `${KEY}.InvoiceDate`, value: '01-09-2026' },
      { label: `${KEY}.DueDate`, value: '' },
      { label: `${KEY}.Subtotal`, value: '1.000,00' },
      { label: `${KEY}.TaxAmount`, value: '210,00' },
      { label: `${KEY}.TotalAmount`, value: '1.210,00' },
    ]);
  });

  it('adds the ERP status only when the invoice has one', () => {
    const withErp = {
      ...invoiceWith('SENT'),
      erpStatus: { nameI18n: { es: 'Contabilizada' }, translatedLocales: ['es'] },
    } as unknown as BusinessPartnerPortalPurchaseInvoiceHeader;

    expect(reviewScreenFacts(source({ invoice: withErp }), 'es', translate)).toContainEqual({
      label: `${KEY}.ErpStatus`,
      value: 'Contabilizada',
    });
    expect(reviewScreenFacts(source(), 'es', translate)?.map(({ label }) => label)).not.toContain(
      `${KEY}.ErpStatus`,
    );
  });

  it('writes the previewed totals, not the stored ones', () => {
    const facts = reviewScreenFacts(
      source({ view: view({ subtotal: 50, taxAmount: 10.5, totalAmount: 60.5 }) }),
      'es',
      translate,
    );

    expect(facts).toContainEqual({ label: `${KEY}.TotalAmount`, value: '60,50' });
  });

  it('adds the total mismatch text and one fact per doubt reason', () => {
    const facts = reviewScreenFacts(
      source({
        view: view({
          warnings: {
            positionTaxes: {},
            breakdowns: {},
            invoice: [warning('TOTAL_AMOUNT_MISMATCH', { expectedAmount: 1210, readAmount: 1200 })],
          },
        }),
        doubtReasons: [
          { code: 'KEY_FIELD_MISSING', params: { field: 'totalAmount' } },
          { code: 'NOT_RECONCILED', params: { humanReviewReason: 'x' } },
        ],
      }),
      'es',
      translate,
    );

    expect(facts).toContainEqual({
      label: `${KEY}.TotalAmount`,
      value: `${KEY}.TotalMismatch|{"expected":"1.210,00","read":"1.200,00"}`,
    });
    expect(facts).toContainEqual({
      label: `${KEY}.Issues.DOUBTFUL_DOCUMENT`,
      value: `${KEY}.DoubtReason.KEY_FIELD_MISSING|{"field":"totalAmount"}`,
    });
    expect(facts?.filter(({ label }) => label === `${KEY}.Issues.DOUBTFUL_DOCUMENT`)).toHaveLength(
      2,
    );
  });

  it('is null without an invoice', () => {
    expect(reviewScreenFacts(source({ invoice: null }), 'es', translate)).toBeNull();
  });
});

describe('reviewScreenRows', () => {
  const position = (id: string, description: string, taxIds: string[]): ReviewPositionModel =>
    ({
      id,
      positionNumber: 0,
      description,
      taxes: taxIds.map((taxId) => ({ id: taxId, taxId: null, label: null, percentage: null })),
    }) as unknown as ReviewPositionModel;

  const source = (overrides: Partial<ReviewRowsSource> = {}): ReviewRowsSource => ({
    positions: [
      position('p1', 'Bolts', ['t1']),
      position('p2', 'Nuts', ['t2']),
      position('p3', 'Washers', ['t3']),
    ],
    view: view({
      taxBreakdowns: [
        { key: 'tax-1', taxId: 'tax-1', percentage: 21, amount: 10 },
        { key: 'UNMATCHED:7', taxId: null, label: 'IGIC', percentage: 7, amount: 3 },
      ],
      warnings: {
        positionTaxes: { t2: [warning('TAX_UNMATCHED')] },
        breakdowns: {
          'UNMATCHED:7': [warning('TAX_AMOUNT_MISMATCH', { expectedAmount: 3, readAmount: 4 })],
        },
        invoice: [],
      },
    }),
    taxNames: { 'tax-1': 'IVA 21%' },
    ...overrides,
  });

  it('counts the lines and lists only the warned ones, numbered as displayed', () => {
    const [lines] = reviewScreenRows(source(), translate);

    expect(lines).toEqual({
      label: `${KEY}.LinesTitle`,
      count: 3,
      rows: [
        {
          label: `${KEY}.ScreenContextLine|{"number":2,"description":"Nuts"}`,
          warnings: [`${KEY}.TaxUnmatched`],
        },
      ],
    });
  });

  it('reads the taxes of a line from the preview when it derived them', () => {
    const [lines] = reviewScreenRows(
      source({
        view: view({
          positions: [{ id: 'p1', taxes: [{ id: 'derived-1' }] }],
          warnings: {
            positionTaxes: { 'derived-1': [warning('TAX_UNMATCHED')], t1: [] },
            breakdowns: {},
            invoice: [],
          },
        }),
      }),
      translate,
    );

    expect(lines?.rows.map(({ label }) => label)).toEqual([
      `${KEY}.ScreenContextLine|{"number":1,"description":"Bolts"}`,
    ]);
  });

  it('keeps one row per line and prefixes each warning with the badge text of its tax', () => {
    const mismatch = (expectedAmount: number) =>
      warning('TAX_AMOUNT_MISMATCH', { expectedAmount, readAmount: 0 });
    const twoTaxes = {
      ...position('p1', 'Bolts', []),
      taxes: [
        { id: 'a', taxId: 'tax-1', label: 'stored', percentage: 21, amount: null },
        { id: 'b', taxId: null, label: 'IGIC', percentage: 7, amount: null },
      ],
    } as unknown as ReviewPositionModel;

    const [lines] = reviewScreenRows(
      source({
        positions: [twoTaxes],
        taxNames: { 'tax-1': 'IVA' },
        view: view({
          warnings: {
            positionTaxes: {
              a: [warning('TAX_UNMATCHED'), mismatch(1)],
              b: [warning('TAX_UNMATCHED'), mismatch(2)],
            },
            breakdowns: {},
            invoice: [],
          },
        }),
      }),
      translate,
    );

    expect(lines?.rows).toEqual([
      {
        label: `${KEY}.ScreenContextLine|{"number":1,"description":"Bolts"}`,
        warnings: [
          `IVA 21%: ${KEY}.TaxUnmatched`,
          `IVA 21%: ${KEY}.RowAmountMismatch|{"expected":"1,00","read":"0,00"}`,
          `IGIC 7%: ${KEY}.TaxUnmatched`,
          `IGIC 7%: ${KEY}.RowAmountMismatch|{"expected":"2,00","read":"0,00"}`,
        ],
      },
    ]);
  });

  it('counts the breakdown rows and lists only the warned ones with the tax text', () => {
    const [, breakdown] = reviewScreenRows(source(), translate);

    expect(breakdown).toEqual({
      label: `${KEY}.BreakdownTitle`,
      count: 2,
      rows: [
        {
          label: 'IGIC 7%',
          warnings: [`${KEY}.RowAmountMismatch|{"expected":"3,00","read":"4,00"}`],
        },
      ],
    });
  });

  it('lists no rows when nothing carries a warning', () => {
    const clean = source({
      view: view({ warnings: { positionTaxes: {}, breakdowns: {}, invoice: [] } }),
    });

    expect(reviewScreenRows(clean, translate).map(({ rows }) => rows)).toEqual([[], []]);
  });
});
