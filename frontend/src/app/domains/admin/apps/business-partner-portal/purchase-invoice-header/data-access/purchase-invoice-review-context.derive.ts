/**
 * What the invoice review screen tells the assistant (`ScreenContextService`). Every builder here
 * is a pure function over the same sources the screen renders from (`flowActionsOf`,
 * `reviewWarningText`, `breakdownTaxText`, the preview view), so the context cannot say anything
 * the screen does not show. Translation is injected: the builders run without Angular.
 */
import { formatIsoDate } from '@aurora';
import { resolveI18nValue } from '@aurora/lib';
import {
  type ScreenAction,
  type ScreenFact,
  type ScreenStatus,
  type ScreenTable,
} from '@aurora/modules/screen-context';
import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import {
  breakdownTaxText,
  flowActionsOf,
  formatAmount,
  isInvoiceEditable,
  lineTaxText,
  reviewWarningText,
  type PurchaseInvoiceReviewModel,
  type PurchaseInvoiceReviewView,
  type ReviewFlowAction,
  type ReviewFlowConditionCode,
  type ReviewPositionModel,
} from './purchase-invoice-review.derive';

const KEY = 'business-partner-portal.purchase-invoice-header';

/** The id the detail and the form contribute their sections under; both must use the same one. */
export const REVIEW_SCREEN_ID = 'business-partner-portal.purchase-invoice-header';

type Invoice = BusinessPartnerPortalPurchaseInvoiceHeader | null | undefined;
type Translate = (key: string, params?: Record<string, unknown>) => string;

export type ReviewScreenAction = 'MODIFY' | ReviewFlowAction | 'SAVE' | 'CANCEL';

export type ReviewScreenConditionCode =
  ReviewFlowConditionCode | 'VIEW_MODE' | 'EDIT_MODE' | 'STATE_EDITABLE';

export interface ReviewScreenActionState {
  action: ReviewScreenAction;
  available: boolean;
  missingConditions: ReviewScreenConditionCode[];
}

/** The key each toolbar button shows; the detail's buttons and the context read the same one. */
export const REVIEW_ACTION_LABEL_KEYS: Record<ReviewScreenAction, string> = {
  MODIFY: `${KEY}.Modify`,
  REPROCESS: `${KEY}.Reprocess`,
  ACCEPT_DUPLICATE: `${KEY}.AcceptDuplicate`,
  ACCEPT_REVIEW: `${KEY}.AcceptReview`,
  RELEASE_HOLD: `${KEY}.ReleaseHold`,
  SAVE: 'Save',
  CANCEL: 'Cancel',
};

const stateOf = (
  action: ReviewScreenAction,
  missingConditions: ReviewScreenConditionCode[],
): ReviewScreenActionState => ({
  action,
  available: missingConditions.length === 0,
  missingConditions,
});

/**
 * Every button of the toolbar with the conditions it is missing, from the same sources the toolbar
 * reads: the mode, `isInvoiceEditable` and `flowActionsOf`. Available means the screen shows it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-057
 */
export function reviewScreenActionsOf(
  invoice: Invoice,
  mode: 'view' | 'edit',
): ReviewScreenActionState[] {
  const isEditing = mode === 'edit';
  const modify: ReviewScreenConditionCode[] = [];
  if (isEditing) modify.push('VIEW_MODE');
  if (!isInvoiceEditable(invoice)) modify.push('STATE_EDITABLE');

  const flow = flowActionsOf(invoice).map(({ action, missingConditions }) =>
    stateOf(action, [...(isEditing ? (['VIEW_MODE'] as const) : []), ...missingConditions]),
  );
  const editOnly: ReviewScreenConditionCode[] = isEditing ? [] : ['EDIT_MODE'];

  return [
    stateOf('MODIFY', modify),
    ...flow,
    stateOf('SAVE', editOnly),
    stateOf('CANCEL', editOnly),
  ];
}

/** The state name in the active language, as the badge shows it. */
export function reviewScreenStatus(invoice: Invoice, lang: string): ScreenStatus | null {
  const name = resolveI18nValue(invoice?.state?.nameI18n, lang, invoice?.state?.translatedLocales);

  return name ? { label: name } : null;
}

/** The issues with the keys of the badges; null while no invoice is loaded. */
export function reviewScreenIssues(invoice: Invoice, translate: Translate): string[] | null {
  if (!invoice) return null;

  return (invoice.issues ?? []).map((issue) => translate(`${KEY}.Issues.${issue}`));
}

export function reviewScreenActions(
  invoice: Invoice,
  mode: 'view' | 'edit',
  translate: Translate,
): ScreenAction[] | null {
  if (!invoice) return null;

  return reviewScreenActionsOf(invoice, mode).map(({ action, available, missingConditions }) => ({
    label: translate(REVIEW_ACTION_LABEL_KEYS[action]),
    available,
    missingConditions: missingConditions.map((code) => translate(`${KEY}.ScreenCondition.${code}`)),
  }));
}

export interface ReviewFactsSource {
  invoice: Invoice;
  model: Pick<PurchaseInvoiceReviewModel, 'supplierInvoiceNumber' | 'invoiceDate' | 'dueDate'>;
  labels: { supplier: string; legalEntity: string };
  view: PurchaseInvoiceReviewView;
  doubtReasons: { code: string; params: Record<string, unknown> }[];
}

/** The header values, totals and invoice-level warnings, as the form and the breakdown show them. */
export function reviewScreenFacts(
  source: ReviewFactsSource,
  lang: string,
  translate: Translate,
): ScreenFact[] | null {
  const { invoice, model, labels, view } = source;
  if (!invoice) return null;

  const fact = (key: string, value: string): ScreenFact => ({
    label: translate(`${KEY}.${key}`),
    value,
  });
  const facts: ScreenFact[] = [fact('InvoiceNumber', invoice.invoiceNumber ?? '')];

  if (invoice.erpStatus) {
    facts.push(
      fact(
        'ErpStatus',
        resolveI18nValue(invoice.erpStatus.nameI18n, lang, invoice.erpStatus.translatedLocales),
      ),
    );
  }
  facts.push(
    fact('Supplier', labels.supplier),
    fact('LegalEntityId', labels.legalEntity),
    fact('SupplierInvoiceNumber', model.supplierInvoiceNumber),
    fact('InvoiceDate', formatIsoDate(model.invoiceDate)),
    fact('DueDate', formatIsoDate(model.dueDate)),
    fact('Subtotal', formatAmount(view.subtotal)),
    fact('TaxAmount', formatAmount(view.taxAmount)),
    fact('TotalAmount', formatAmount(view.totalAmount)),
  );

  const totalMismatch = view.warnings.invoice.find(({ code }) => code === 'TOTAL_AMOUNT_MISMATCH');
  if (totalMismatch) {
    facts.push(fact('TotalAmount', reviewWarningText(totalMismatch, translate)));
  }
  for (const reason of source.doubtReasons) {
    facts.push(
      fact(
        'Issues.DOUBTFUL_DOCUMENT',
        translate(`${KEY}.DoubtReason.${reason.code}`, reason.params),
      ),
    );
  }

  return facts;
}

export interface ReviewRowsSource {
  /** The lines in the order the grid shows them. */
  positions: readonly ReviewPositionModel[];
  view: PurchaseInvoiceReviewView;
  taxNames: Record<string, string>;
}

/** The lines and the tax breakdown tables: every row counted, only the warned ones listed. */
export function reviewScreenRows(source: ReviewRowsSource, translate: Translate): ScreenTable[] {
  const { positions, view, taxNames } = source;

  const lineRows = positions.flatMap((position, index) => {
    // The grid shows the taxes the last preview derived, and the model's until one answers.
    const taxes = view.positions.find(({ id }) => id === position.id)?.taxes ?? position.taxes;
    // Each warning carries the badge text of its tax, as the grid shows it under that badge.
    const warnings = taxes.flatMap((tax) => {
      const taxText = lineTaxText(tax, taxNames);

      return (view.warnings.positionTaxes[tax.id] ?? []).map((warning) => {
        const text = reviewWarningText(warning, translate);

        return taxText ? `${taxText}: ${text}` : text;
      });
    });

    return warnings.length
      ? [
          {
            label: translate(`${KEY}.ScreenContextLine`, {
              number: index + 1,
              description: position.description,
            }),
            warnings,
          },
        ]
      : [];
  });

  const breakdownRows = view.taxBreakdowns.flatMap((row) => {
    const warnings = (view.warnings.breakdowns[row.key] ?? []).map((warning) =>
      reviewWarningText(warning, translate),
    );

    return warnings.length ? [{ label: breakdownTaxText(row, taxNames, translate), warnings }] : [];
  });

  return [
    { label: translate(`${KEY}.LinesTitle`), count: positions.length, rows: lineRows },
    {
      label: translate(`${KEY}.BreakdownTitle`),
      count: view.taxBreakdowns.length,
      rows: breakdownRows,
    },
  ];
}
