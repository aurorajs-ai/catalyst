/**
 * Pure mapping between the loaded purchase invoice, the edit model of the review screen and the
 * payloads of the preview and save operations.
 *
 * The frontend never derives an amount: the line taxes, the breakdown rows, the subtotal, the tax
 * amount and the expected total all come back from the backend preview, which computes them with
 * the same function the save uses. What leaves from here is what the reviewer decided (texts,
 * dates, ids, line quantity, unit price and discount, the taxes a line carries, typed breakdown amounts in manual mode) and
 * nothing computed.
 */
import {
  buildCustomFieldCaptureModel,
  buildCustomFieldSubmission,
  type CustomFieldCaptureDefinition,
  type CustomFieldCaptureValue,
  type CustomFieldValueRow,
  type MultipleSearchSelectOption,
} from '@aurora';
import {
  type BusinessPartnerPortalPartnerAddress,
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
  type BusinessPartnerPortalPreviewPurchaseInvoiceHeaderQuery,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSavePurchaseInvoiceHeaderInput,
} from '@src/src/app/aurora.types';

/** The derived result of the preview operation, as the screen receives it. */
export type PurchaseInvoiceReviewPreview = NonNullable<
  BusinessPartnerPortalPreviewPurchaseInvoiceHeaderQuery['businessPartnerPortalPreviewPurchaseInvoiceHeader']
>;
export type PurchaseInvoiceReviewWarning = PurchaseInvoiceReviewPreview['warnings'][number];

/** The custom-field definitions of the header and of a line, as the capture form uses them. */
export interface PurchaseInvoiceReviewDefinitions {
  readonly header: ReadonlyArray<CustomFieldCaptureDefinition>;
  readonly line: ReadonlyArray<CustomFieldCaptureDefinition>;
}

const NO_DEFINITIONS: PurchaseInvoiceReviewDefinitions = { header: [], line: [] };

type CustomFieldRecord = Record<string, CustomFieldCaptureValue>;

export interface ReviewTaxModel {
  /** Id of the stored line tax, or a client UUID for a new one. */
  id: string;
  /** Catalog tax; null for an unmatched read, which keeps its stored percentage and label. */
  taxId: string | null;
  label: string | null;
  percentage: number | null;
  /** Display only: the last stored or previewed amount. Never sent. */
  amount: number | null;
}

export type DiscountSource = 'percent' | 'amount';

export interface ReviewPositionModel {
  /** Client-generated UUID; it identifies the stored row when it exists. */
  id: string;
  /** Order of the line; the payload lists the lines sorted by it. */
  positionNumber: number;
  description: string;
  /** Read-only on this screen: the product code is never sent. */
  productCode: string | null;
  quantity: number;
  unitPrice: number;
  /**
   * Both discount figures are held, but only the one named by `discountSource` is sent; the other
   * is what the preview derived (display only). An emptied input holds null.
   */
  discountPercent: number | null;
  discountAmount: number | null;
  /** The discount figure the person wrote last. A loaded line starts with its stored percent. */
  discountSource: DiscountSource;
  /** Display only: the amount the server computed (stored, then previewed). Never sent. */
  positionTotal: number;
  taxes: ReviewTaxModel[];
  customFieldValues: CustomFieldRecord;
  /** The values the line was loaded with: only what differs from it is submitted. */
  customFieldSeed: CustomFieldRecord;
}

export interface ReviewBreakdownModel {
  /** The catalog taxId, or `UNMATCHED:<percentage>` for a row without one. */
  key: string;
  taxId: string | null;
  label: string | null;
  percentage: number | null;
  base: number | null;
  /** Typed by the reviewer in manual mode; otherwise display only. */
  amount: number | null;
}

export interface PurchaseInvoiceReviewModel {
  id: string;
  legalEntityId: string | null;
  businessPartnerId: string | null;
  supplierInvoiceNumber: string;
  originalSupplierInvoiceNumber: string;
  invoiceDate: string | null;
  registrationDate: string | null;
  dueDate: string | null;
  paymentMethodId: string | null;
  fiscalPositionId: string | null;
  notes: string;
  hasManualTaxAmounts: boolean;
  /** True only after the supplier selector emitted a selection during this edit. */
  isSupplierSelected: boolean;
  /** True only after the legal-entity selector emitted a selection during this edit. */
  isLegalEntitySelected: boolean;
  customFieldValues: CustomFieldRecord;
  customFieldSeed: CustomFieldRecord;
  positions: ReviewPositionModel[];
  taxBreakdowns: ReviewBreakdownModel[];
  /** Stored amounts, shown until the first preview. Never sent. */
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
}

export type ReviewSavePayload = Omit<
  BusinessPartnerPortalSavePurchaseInvoiceHeaderInput,
  'customFieldValues' | 'positions'
> & {
  customFieldValues: { definitionId: string; value: CustomFieldCaptureValue }[];
  positions: {
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    // Exactly one is present: the save validates a present null against a non-nullable decimal.
    discountPercent?: number;
    discountAmount?: number;
    taxes: { id: string; taxId: string | null }[];
    customFieldValues: { definitionId: string; value: CustomFieldCaptureValue }[];
  }[];
};

export type ReviewPreviewPayload = BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput;

export interface ReviewWarningGroups {
  /** By id of the line tax the warning points at. */
  positionTaxes: Record<string, PurchaseInvoiceReviewWarning[]>;
  /** By breakdown row key. */
  breakdowns: Record<string, PurchaseInvoiceReviewWarning[]>;
  /** The warnings of the whole invoice (totals, tax id verdicts). */
  invoice: PurchaseInvoiceReviewWarning[];
}

/** A line tax as shown: from the model before a preview, as the backend derived it after. */
export interface ReviewViewTax {
  id: string;
  taxId?: string | null;
  label?: string | null;
  percentage?: number | null;
  amount?: number | null;
}

export interface PurchaseInvoiceReviewView {
  positions: { id: string; taxes: ReviewViewTax[] }[];
  taxBreakdowns: {
    key: string;
    taxId?: string | null;
    label?: string | null;
    percentage?: number | null;
    base?: number | null;
    amount?: number | null;
  }[];
  /** Read rows no derived row explains; guidance only, in no total. Empty until a preview answers. */
  unassignedReadTaxBreakdowns: PurchaseInvoiceReviewPreview['unassignedReadTaxBreakdowns'];
  subtotal: number;
  taxAmount: number;
  /** Subtotal plus the signed breakdown rows: the one total, derived and stored by the save. */
  totalAmount: number;
  warnings: ReviewWarningGroups;
  /** Null until a preview answered. */
  supplierTin: PurchaseInvoiceReviewPreview['supplierTin'] | null;
  legalEntityTin: PurchaseInvoiceReviewPreview['legalEntityTin'] | null;
}

const isPresent = <T>(value: T | null | undefined): value is T => value != null;

const breakdownKey = (taxId: string | null, percentage: number | null): string =>
  taxId ?? `UNMATCHED:${percentage}`;

const byPositionNumber = (a: ReviewPositionModel, b: ReviewPositionModel): number =>
  a.positionNumber - b.positionNumber;

/** An emptied text input holds '' (Signal Forms); the backend must receive null, not ''. */
const blankToNull = (value: string): string | null => (value.trim() === '' ? null : value);

/**
 * Extraction stores an amount-only printed discount as percent 0 with a non-zero amount: that
 * amount is the figure the line was written with, so editing quantity or price must keep it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-084
 */
const loadedDiscountSource = (position: {
  discountPercent?: number | null;
  discountAmount?: number | null;
}): DiscountSource =>
  (position.discountPercent ?? 0) === 0 && (position.discountAmount ?? 0) !== 0
    ? 'amount'
    : 'percent';

/** Seeds the edit model from the loaded invoice (positions, taxes, breakdown and custom fields). */
export function buildReviewModel(
  invoice: BusinessPartnerPortalPurchaseInvoiceHeader,
  definitions: PurchaseInvoiceReviewDefinitions = NO_DEFINITIONS,
): PurchaseInvoiceReviewModel {
  const headerSeed = buildCustomFieldCaptureModel(
    definitions.header,
    (invoice.customFieldValues ?? []).filter(isPresent) as CustomFieldValueRow[],
  );

  const positions: ReviewPositionModel[] = (invoice.positions ?? [])
    .filter(isPresent)
    .map((position) => {
      const lineSeed = buildCustomFieldCaptureModel(
        definitions.line,
        (position.customFieldValues ?? []).filter(isPresent) as CustomFieldValueRow[],
      );

      return {
        id: position.id,
        positionNumber: position.positionNumber,
        description: position.description,
        productCode: position.productCode ?? null,
        quantity: position.quantity,
        unitPrice: position.unitPrice,
        discountPercent: position.discountPercent,
        discountAmount: position.discountAmount,
        discountSource: loadedDiscountSource(position),
        positionTotal: position.positionTotal,
        taxes: (position.taxes ?? []).filter(isPresent).map((tax) => ({
          id: tax.id,
          taxId: tax.taxId ?? null,
          label: tax.label ?? null,
          percentage: tax.percentage ?? null,
          amount: tax.amount ?? null,
        })),
        customFieldValues: { ...lineSeed },
        customFieldSeed: lineSeed,
      };
    })
    .sort(byPositionNumber);

  return {
    id: invoice.id,
    legalEntityId: invoice.legalEntityId ?? null,
    businessPartnerId: invoice.businessPartnerId ?? null,
    supplierInvoiceNumber: invoice.supplierInvoiceNumber ?? '',
    originalSupplierInvoiceNumber: invoice.originalSupplierInvoiceNumber ?? '',
    invoiceDate: invoice.invoiceDate ?? null,
    registrationDate: invoice.registrationDate ?? null,
    dueDate: invoice.dueDate ?? null,
    paymentMethodId: invoice.paymentMethodId ?? null,
    fiscalPositionId: invoice.fiscalPositionId ?? null,
    notes: invoice.notes ?? '',
    hasManualTaxAmounts: invoice.hasManualTaxAmounts,
    isSupplierSelected: false,
    isLegalEntitySelected: false,
    customFieldValues: { ...headerSeed },
    customFieldSeed: headerSeed,
    positions,
    taxBreakdowns: (invoice.taxBreakdowns ?? []).filter(isPresent).map((row) => ({
      key: breakdownKey(row.taxId ?? null, row.percentage ?? null),
      taxId: row.taxId ?? null,
      label: row.label ?? null,
      percentage: row.percentage ?? null,
      base: row.base ?? null,
      amount: row.amount ?? null,
    })),
    subtotal: invoice.subtotal,
    taxAmount: invoice.taxAmount,
    totalAmount: invoice.totalAmount,
  };
}

/** The supplier selector emitted a selection: even the same supplier repeats the master copy. */
export function selectSupplier(
  model: PurchaseInvoiceReviewModel,
  businessPartnerId: string | null,
): PurchaseInvoiceReviewModel {
  return { ...model, businessPartnerId, isSupplierSelected: true };
}

/** The legal-entity selector emitted a selection: even the same one repeats the master copy. */
export function selectLegalEntity(
  model: PurchaseInvoiceReviewModel,
  legalEntityId: string | null,
): PurchaseInvoiceReviewModel {
  return { ...model, legalEntityId, isLegalEntitySelected: true };
}

/** Ids of the catalog taxes of category PASS_THROUGH: their row amount is always its base. */
export type PassThroughTaxIds = ReadonlySet<string>;

const NO_PASS_THROUGH: PassThroughTaxIds = new Set();

const isPassThroughRow = (row: { taxId?: string | null }, ids: PassThroughTaxIds): boolean =>
  row.taxId != null && ids.has(row.taxId);

/**
 * Typed amounts leave only in manual mode, and only for the rows that have one. A pass-through
 * row never sends one: the backend takes its base as the amount.
 */
function manualBreakdownAmounts(
  model: PurchaseInvoiceReviewModel,
  passThroughTaxIds: PassThroughTaxIds,
): { key: string; amount: number }[] {
  if (!model.hasManualTaxAmounts) return [];

  return model.taxBreakdowns
    .filter(
      (row): row is ReviewBreakdownModel & { amount: number } =>
        row.amount !== null && !isPassThroughRow(row, passThroughTaxIds),
    )
    .map(({ key, amount }) => ({ key, amount }));
}

/**
 * Rounds to the scale of the column, half away from zero, as the server does (`toPrecision(15)`
 * drops the binary noise first), so preview and save receive the very same values.
 */
function roundToScale(value: number, scale: number): number {
  const factor = 10 ** scale;
  const scaled = Number((Math.abs(value) * factor).toPrecision(15));

  // `+ 0` turns a negative zero into a plain 0.
  return (Math.sign(value) * Math.round(scaled)) / factor + 0;
}

/* #region AI customizations */
const QUANTITY_SCALE = 4;
/** Line money columns (unit price, discount amount) hold 4 decimals; the screen shows cents. */
const LINE_AMOUNT_SCALE = 4;
const PERCENT_SCALE = 2;
/* #endregion AI customizations */

/**
 * What the person decides about a line's amount: quantity, unit price and ONE discount figure, the
 * one written last (the server derives the other and rejects a line that sends both or neither).
 * The other key is absent, never null: the save validates a present null against a non-nullable
 * decimal. An emptied discount input is no discount: 0. Figures leave rounded to their column scale:
 * unit price and discount amount at 4 decimals (a stored 4-decimal value goes back untouched),
 * discount percent at 2.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-085
 */
function lineAmountInputs(
  position: ReviewPositionModel,
): Pick<
  ReviewSavePayload['positions'][number],
  'quantity' | 'unitPrice' | 'discountPercent' | 'discountAmount'
> {
  const common = {
    quantity: roundToScale(position.quantity, QUANTITY_SCALE),
    unitPrice: roundToScale(position.unitPrice, LINE_AMOUNT_SCALE),
  };

  return position.discountSource === 'percent'
    ? { ...common, discountPercent: roundToScale(position.discountPercent ?? 0, PERCENT_SCALE) }
    : { ...common, discountAmount: roundToScale(position.discountAmount ?? 0, LINE_AMOUNT_SCALE) };
}

/**
 * The payload of the save operation. The lines go sorted by `positionNumber` (the backend stores
 * the array order), the ids are the client ones, and nothing computed is included: no tax amount,
 * percentage, subtotal or total.
 */
export function toSavePayload(
  model: PurchaseInvoiceReviewModel,
  definitions: PurchaseInvoiceReviewDefinitions = NO_DEFINITIONS,
  passThroughTaxIds: PassThroughTaxIds = NO_PASS_THROUGH,
): ReviewSavePayload {
  return {
    id: model.id,
    legalEntityId: model.legalEntityId,
    businessPartnerId: model.businessPartnerId,
    supplierInvoiceNumber: blankToNull(model.supplierInvoiceNumber),
    originalSupplierInvoiceNumber: blankToNull(model.originalSupplierInvoiceNumber),
    invoiceDate: model.invoiceDate,
    registrationDate: model.registrationDate,
    dueDate: model.dueDate,
    paymentMethodId: model.paymentMethodId,
    fiscalPositionId: model.fiscalPositionId,
    notes: blankToNull(model.notes),
    hasManualTaxAmounts: model.hasManualTaxAmounts,
    isSupplierSelected: model.isSupplierSelected,
    isLegalEntitySelected: model.isLegalEntitySelected,
    customFieldValues: [
      ...buildCustomFieldSubmission(
        definitions.header,
        model.customFieldValues,
        model.customFieldSeed,
      ),
    ],
    positions: [...model.positions].sort(byPositionNumber).map((position) => ({
      id: position.id,
      description: position.description,
      ...lineAmountInputs(position),
      taxes: position.taxes.map(({ id, taxId }) => ({ id, taxId })),
      customFieldValues: [
        ...buildCustomFieldSubmission(
          definitions.line,
          position.customFieldValues,
          position.customFieldSeed,
        ),
      ],
    })),
    taxBreakdownAmounts: manualBreakdownAmounts(model, passThroughTaxIds),
  };
}

/** The payload of the preview operation: what the derivation needs and nothing else. */
export function toPreviewPayload(
  model: PurchaseInvoiceReviewModel,
  passThroughTaxIds: PassThroughTaxIds = NO_PASS_THROUGH,
): ReviewPreviewPayload {
  return {
    id: model.id,
    legalEntityId: model.legalEntityId,
    businessPartnerId: model.businessPartnerId,
    fiscalPositionId: model.fiscalPositionId,
    hasManualTaxAmounts: model.hasManualTaxAmounts,
    positions: [...model.positions].sort(byPositionNumber).map((position) => ({
      id: position.id,
      ...lineAmountInputs(position),
      taxes: position.taxes.map(({ id, taxId }) => ({ id, taxId })),
    })),
    taxBreakdownAmounts: manualBreakdownAmounts(model, passThroughTaxIds),
  };
}

const emptyWarnings = (): ReviewWarningGroups => ({
  positionTaxes: {},
  breakdowns: {},
  invoice: [],
});

/** Groups the warnings by what they point at: a line tax, a breakdown row, or the invoice. */
export function groupReviewWarnings(
  warnings: ReadonlyArray<PurchaseInvoiceReviewWarning>,
): ReviewWarningGroups {
  const groups = emptyWarnings();

  for (const warning of warnings) {
    if (warning.rowKind === 'POSITION_TAX' && warning.rowId) {
      (groups.positionTaxes[warning.rowId] ??= []).push(warning);
    } else if (warning.rowKind === 'TAX_BREAKDOWN' && warning.rowId) {
      (groups.breakdowns[warning.rowId] ??= []).push(warning);
    } else {
      groups.invoice.push(warning);
    }
  }

  return groups;
}

/** One cause of line-tax warnings: the same warning on the same tax, however many lines show it. */
export interface LineTaxWarningCause {
  warning: PurchaseInvoiceReviewWarning;
  tax: ReviewViewTax;
  /** Distinct lines the cause affects. */
  lineCount: number;
}

/**
 * Collapses the line-tax warnings into one row per cause (same warning code on the same tax text), in order of first appearance. A line counts once per cause, however many of its taxes
 * share it.
 */
export function groupLineTaxWarningCauses(
  positions: ReadonlyArray<{ id: string; taxes: ReadonlyArray<ReviewViewTax> }>,
  positionTaxWarnings: ReviewWarningGroups['positionTaxes'],
  taxNames: Record<string, string>,
): LineTaxWarningCause[] {
  const causes = new Map<string, LineTaxWarningCause & { lineIds: Set<string> }>();

  for (const position of positions) {
    for (const tax of position.taxes) {
      for (const warning of positionTaxWarnings[tax.id] ?? []) {
        // Never the detail: the backend puts the row's own id and figures in it, so it is unique.
        const key = JSON.stringify([warning.code, lineTaxText(tax, taxNames)]);
        const cause = causes.get(key) ?? { warning, tax, lineCount: 0, lineIds: new Set<string>() };
        cause.lineIds.add(position.id);
        cause.lineCount = cause.lineIds.size;
        causes.set(key, cause);
      }
    }
  }

  return [...causes.values()].map(({ warning, tax, lineCount }) => ({ warning, tax, lineCount }));
}

/** The tax id verdicts the screen shows before any preview answered. */
export interface ReviewTinVerdicts {
  supplierTin: PurchaseInvoiceReviewView['supplierTin'];
  legalEntityTin: PurchaseInvoiceReviewView['legalEntityTin'];
}

const NO_TIN_VERDICTS: ReviewTinVerdicts = { supplierTin: null, legalEntityTin: null };

/**
 * What the screen shows without editing: the stored amounts, the verdicts it is given and the
 * warnings of the live preview (none before one answered). Unassigned read rows stay edit-only.
 */
export function viewFromModel(
  model: PurchaseInvoiceReviewModel,
  tins: ReviewTinVerdicts = NO_TIN_VERDICTS,
  warnings: ReviewWarningGroups = emptyWarnings(),
): PurchaseInvoiceReviewView {
  return {
    positions: [...model.positions]
      .sort(byPositionNumber)
      .map(({ id, taxes }) => ({ id, taxes: [...taxes] })),
    taxBreakdowns: model.taxBreakdowns.map(({ key, taxId, label, percentage, base, amount }) => ({
      key,
      taxId,
      label,
      percentage,
      base,
      amount,
    })),
    unassignedReadTaxBreakdowns: [],
    subtotal: model.subtotal,
    taxAmount: model.taxAmount,
    totalAmount: model.totalAmount,
    warnings,
    supplierTin: tins.supplierTin,
    legalEntityTin: tins.legalEntityTin,
  };
}

/**
 * Merges the preview into the view: the taxes of a line come from the preview (the stored ones stay
 * for a line it omits, e.g. a line added after the request left), and breakdown, totals, verdicts
 * and warnings are taken as the backend derived them.
 */
export function mergePreviewIntoView(
  model: PurchaseInvoiceReviewModel,
  preview: PurchaseInvoiceReviewPreview,
): PurchaseInvoiceReviewView {
  const derivedTaxesByLine = new Map(preview.positions.map(({ id, taxes }) => [id, taxes]));

  return {
    positions: [...model.positions]
      .sort(byPositionNumber)
      .map(({ id, taxes }) => ({ id, taxes: derivedTaxesByLine.get(id) ?? [...taxes] })),
    taxBreakdowns: preview.taxBreakdowns,
    unassignedReadTaxBreakdowns: preview.unassignedReadTaxBreakdowns,
    subtotal: preview.subtotal,
    taxAmount: preview.taxAmount,
    totalAmount: preview.totalAmount,
    warnings: groupReviewWarnings(preview.warnings),
    supplierTin: preview.supplierTin,
    legalEntityTin: preview.legalEntityTin,
  };
}

/** A catalog tax as the line selector needs it. */
export interface PurchaseTaxCatalogItem {
  id: string;
  name: string;
  percentage: number;
  taxGroup: { rowId: number; name: string };
}

export interface ReviewSelectOption {
  value: string;
  label: string;
}

/**
 * A business partner has no name of its own: it lives in its tenant (the master-data copy takes
 * `supplierLegalName` from there), so the label is the tenant name and the tax id.
 */
export function supplierOptionOf(supplier: {
  id: string;
  externalId?: string | null;
  tin?: string | null;
  tenant?: { name?: string | null } | null;
}): ReviewSelectOption {
  const label = [supplier.tenant?.name, supplier.tin].filter((part) => part).join(' · ');

  return { value: supplier.id, label: label || (supplier.externalId ?? '') };
}

/**
 * The legal-entity master copies its legal name onto the invoice, so that is what the reviewer
 * knows it by; the tax id follows, as on a supplier.
 */
export function legalEntityOptionOf(legalEntity: {
  id: string;
  name: string;
  legalName?: string | null;
  tin?: string | null;
}): ReviewSelectOption {
  const label = [legalEntity.legalName ?? legalEntity.name, legalEntity.tin]
    .filter((part) => part)
    .join(' · ');

  return { value: legalEntity.id, label };
}

/** The catalog name already carries the rate, so the label is the name alone. */
export function taxOptionOf(tax: PurchaseTaxCatalogItem): MultipleSearchSelectOption {
  return { value: tax.id, label: tax.name, group: tax.taxGroup.name };
}

/**
 * Groups in the creation order of the tax group (a name order would put "Other" before "VAT"),
 * options by percentage and then name (the names embed the rate as text, so "10%" sorts before "4%").
 */
export function taxOptionsOf(
  catalog: ReadonlyArray<PurchaseTaxCatalogItem>,
): MultipleSearchSelectOption[] {
  return [...catalog]
    .sort(
      (a, b) =>
        a.taxGroup.rowId - b.taxGroup.rowId ||
        a.percentage - b.percentage ||
        a.name.localeCompare(b.name),
    )
    .map(taxOptionOf);
}

/**
 * Only an invoice in review or in error is edited by a person; in every other state the pipeline,
 * a hold or the record of what was sent owns it. The backend rejects the save with 409 otherwise.
 */
const EDITABLE_STATE_CATEGORIES: ReadonlySet<string> = new Set(['REVIEW', 'ERROR']);

/**
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-057
 */
export function isInvoiceEditable(
  invoice: BusinessPartnerPortalPurchaseInvoiceHeader | null | undefined,
): boolean {
  const category = invoice?.state?.category?.code;

  return !!category && EDITABLE_STATE_CATEGORIES.has(category);
}

/** The flow actions of the detail, in the order the buttons are shown. */
export type ReviewFlowAction = 'REPROCESS' | 'ACCEPT_DUPLICATE' | 'ACCEPT_REVIEW' | 'RELEASE_HOLD';

export type ReviewFlowConditionCode =
  | 'STATE_IN_REVIEW_OR_ERROR'
  | 'STATE_IN_REVIEW'
  | 'STATE_BLOCKED'
  | 'ISSUE_DUPLICATED'
  | 'ISSUE_DOUBTFUL_DOCUMENT'
  | 'NO_EXTRACTION_FAILED'
  | 'SUPPLIER_ASSIGNED';

type ReviewFlowInvoice = BusinessPartnerPortalPurchaseInvoiceHeader | null | undefined;

interface ReviewFlowCondition {
  code: ReviewFlowConditionCode;
  holds: (invoice: ReviewFlowInvoice) => boolean;
}

const issuesOf = (invoice: ReviewFlowInvoice): readonly string[] => invoice?.issues ?? [];

const STATE_IN_REVIEW_OR_ERROR: ReviewFlowCondition = {
  code: 'STATE_IN_REVIEW_OR_ERROR',
  holds: (invoice) => invoice?.state?.code === 'IN_REVIEW' || invoice?.state?.code === 'ERROR',
};
const STATE_IN_REVIEW: ReviewFlowCondition = {
  code: 'STATE_IN_REVIEW',
  holds: (invoice) => invoice?.state?.code === 'IN_REVIEW',
};
const STATE_BLOCKED: ReviewFlowCondition = {
  code: 'STATE_BLOCKED',
  holds: (invoice) => invoice?.state?.code === 'BLOCKED',
};
const ISSUE_DUPLICATED: ReviewFlowCondition = {
  code: 'ISSUE_DUPLICATED',
  holds: (invoice) => issuesOf(invoice).includes('DUPLICATED'),
};
const ISSUE_DOUBTFUL_DOCUMENT: ReviewFlowCondition = {
  code: 'ISSUE_DOUBTFUL_DOCUMENT',
  holds: (invoice) => issuesOf(invoice).includes('DOUBTFUL_DOCUMENT'),
};
const NO_EXTRACTION_FAILED: ReviewFlowCondition = {
  code: 'NO_EXTRACTION_FAILED',
  holds: (invoice) => !issuesOf(invoice).includes('EXTRACTION_FAILED'),
};
const SUPPLIER_ASSIGNED: ReviewFlowCondition = {
  code: 'SUPPLIER_ASSIGNED',
  holds: (invoice) => invoice?.businessPartnerId != null,
};

/**
 * What each flow action needs. Declaration order is button order. A doubtful document read without
 * a failed extraction and with a supplier assigned lets the reviewer vouch for the key fields
 * instead of asking step 2 again.
 */
const REVIEW_FLOW_CONDITIONS: Record<ReviewFlowAction, readonly ReviewFlowCondition[]> = {
  REPROCESS: [STATE_IN_REVIEW_OR_ERROR],
  ACCEPT_DUPLICATE: [STATE_IN_REVIEW, ISSUE_DUPLICATED],
  ACCEPT_REVIEW: [
    STATE_IN_REVIEW,
    ISSUE_DOUBTFUL_DOCUMENT,
    NO_EXTRACTION_FAILED,
    SUPPLIER_ASSIGNED,
  ],
  RELEASE_HOLD: [STATE_BLOCKED],
};

export interface ReviewFlowActionState {
  action: ReviewFlowAction;
  /** No condition is missing. */
  available: boolean;
  missingConditions: ReviewFlowConditionCode[];
}

/**
 * Every flow action of the detail for an invoice, in button order, with the conditions it is
 * missing; the buttons show the available ones. Decided by the state code, issues and supplier
 * alone. The screen never decides the target state of a reprocess nor checks permissions: the
 * backend does.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-042
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-054
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-056
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-075
 */
export function flowActionsOf(invoice: ReviewFlowInvoice): ReviewFlowActionState[] {
  return (Object.keys(REVIEW_FLOW_CONDITIONS) as ReviewFlowAction[]).map((action) => {
    const missingConditions = REVIEW_FLOW_CONDITIONS[action]
      .filter((condition) => !condition.holds(invoice))
      .map(({ code }) => code);

    return { action, available: missingConditions.length === 0, missingConditions };
  });
}

type ReviewTranslate = (key: string, params?: Record<string, unknown>) => string;

interface AmountMismatchDetail {
  expectedAmount?: number | null;
  readAmount?: number | null;
}

/**
 * The text of a line, breakdown or invoice warning. The screen and the assistant context call this
 * one function so both say the same thing.
 */
export function reviewWarningText(
  warning: PurchaseInvoiceReviewWarning,
  translate: ReviewTranslate,
): string {
  const detail = (warning.detail ?? {}) as AmountMismatchDetail;
  const amounts = {
    expected: formatAmount(detail.expectedAmount),
    read: formatAmount(detail.readAmount),
  };

  if (warning.code === 'TAX_AMOUNT_MISMATCH') {
    return translate('business-partner-portal.purchase-invoice-header.RowAmountMismatch', amounts);
  }
  if (warning.code === 'TOTAL_AMOUNT_MISMATCH') {
    return translate('business-partner-portal.purchase-invoice-header.TotalMismatch', amounts);
  }

  if (warning.code === 'TAX_AMBIGUOUS') {
    return translate('business-partner-portal.purchase-invoice-header.TaxAmbiguous');
  }

  return translate('business-partner-portal.purchase-invoice-header.TaxUnmatched');
}

/**
 * The text of a line-tax cause row: one text per warning code, without the figures of any single
 * line, because the row stands for every line sharing the cause. The per-line text stays in the
 * badge (`reviewWarningText`).
 */
export function lineTaxWarningCauseText(code: string, translate: ReviewTranslate): string {
  if (code === 'TAX_AMOUNT_MISMATCH') {
    return translate('business-partner-portal.purchase-invoice-header.TaxAmountMismatchCause');
  }
  if (code === 'TAX_AMBIGUOUS') {
    return translate('business-partner-portal.purchase-invoice-header.TaxAmbiguous');
  }

  return translate('business-partner-portal.purchase-invoice-header.TaxUnmatched');
}

/**
 * The text of a line tax badge: the catalog name when the tax has one, else the stored label, then
 * the percentage. The lines grid and the assistant context both call this one function.
 */
export function lineTaxText(
  tax: { taxId?: string | null; label?: string | null; percentage?: number | null },
  taxNames: Record<string, string>,
): string {
  const name = (tax.taxId ? taxNames[tax.taxId] : undefined) ?? tax.label;

  return [name, tax.percentage == null ? null : `${tax.percentage}%`]
    .filter((part) => part)
    .join(' ');
}

/** The catalog name when the row has a catalog tax, else what the row read, else a placeholder. */
export function breakdownTaxText(
  row: { taxId?: string | null; label?: string | null; percentage?: number | null },
  taxNames: Record<string, string>,
  translate: ReviewTranslate,
): string {
  const catalogName = row.taxId ? taxNames[row.taxId] : undefined;
  if (catalogName) return catalogName;

  const read = [row.label, row.percentage == null ? null : `${row.percentage}%`]
    .filter((part) => part)
    .join(' ');

  return read || translate('business-partner-portal.purchase-invoice-header.UnidentifiedTax');
}

/** Renumbers the lines 1..n in their current array order: that order is what the save stores. */
function renumbered(positions: ReviewPositionModel[]): ReviewPositionModel[] {
  return positions.map((position, index) => ({ ...position, positionNumber: index + 1 }));
}

const sortedPositions = (model: PurchaseInvoiceReviewModel): ReviewPositionModel[] =>
  [...model.positions].sort(byPositionNumber);

/** A line added on this screen starts with quantity 1, unit price 0 and no discount (percent). */
export function addPosition(
  model: PurchaseInvoiceReviewModel,
  id: string,
  definitions: PurchaseInvoiceReviewDefinitions = NO_DEFINITIONS,
): PurchaseInvoiceReviewModel {
  const seed = buildCustomFieldCaptureModel(definitions.line, []);
  const added: ReviewPositionModel = {
    id,
    positionNumber: 0,
    description: '',
    productCode: null,
    quantity: 1,
    unitPrice: 0,
    discountPercent: 0,
    discountAmount: 0,
    discountSource: 'percent',
    positionTotal: 0,
    taxes: [],
    customFieldValues: { ...seed },
    customFieldSeed: seed,
  };

  return { ...model, positions: renumbered([...sortedPositions(model), added]) };
}

export function removePosition(
  model: PurchaseInvoiceReviewModel,
  id: string,
): PurchaseInvoiceReviewModel {
  return {
    ...model,
    positions: renumbered(sortedPositions(model).filter((position) => position.id !== id)),
  };
}

export function movePosition(
  model: PurchaseInvoiceReviewModel,
  previousIndex: number,
  currentIndex: number,
): PurchaseInvoiceReviewModel {
  const positions = sortedPositions(model);
  const [moved] = positions.splice(previousIndex, 1);
  positions.splice(currentIndex, 0, moved);

  return { ...model, positions: renumbered(positions) };
}

/**
 * Applies the catalog taxes picked in the line selector. A tax that stays keeps its stored row (so
 * the backend updates it), a new one gets a client row id, a deselected one goes. An unmatched read
 * is not in the selector: a newly picked tax of its percentage identifies it and replaces it, and any
 * other stays until `removeUnmatchedTax`. Deselecting that tax later does not bring the read back.
 */
export function setPositionTaxes(
  position: ReviewPositionModel,
  taxIds: ReadonlyArray<string>,
  catalog: ReadonlyArray<Pick<PurchaseTaxCatalogItem, 'id' | 'name' | 'percentage'>>,
  newId: () => string,
): ReviewPositionModel {
  const wanted = new Set(taxIds);
  const present = new Set(position.taxes.map(({ taxId }) => taxId));
  const added: ReviewTaxModel[] = taxIds
    .filter((taxId) => !present.has(taxId))
    .map((taxId) => {
      const tax = catalog.find(({ id }) => id === taxId);

      return {
        id: newId(),
        taxId,
        label: tax?.name ?? null,
        percentage: tax?.percentage ?? null,
        amount: null,
      };
    });
  const addedPercentages = new Set(added.map(({ percentage }) => percentage));
  const kept = position.taxes.filter(({ taxId, percentage }) =>
    taxId === null ? !addedPercentages.has(percentage) : wanted.has(taxId),
  );

  return { ...position, taxes: [...kept, ...added] };
}

export function removeUnmatchedTax(
  position: ReviewPositionModel,
  taxRowId: string,
): ReviewPositionModel {
  return {
    ...position,
    taxes: position.taxes.filter(({ id, taxId }) => !(id === taxRowId && taxId === null)),
  };
}

/**
 * Aligns the breakdown rows of the model with the rows the preview derived, so every row the
 * screen shows has an amount field to bind. A new row starts with no typed amount (null), except
 * in manual mode, where it starts from the amount shown; an amount already there is never
 * replaced (a pass-through row always follows the derived amount, which is its base), and a row
 * the lines no longer carry goes. When no row changes the same model comes
 * back, so the preview it triggers cannot trigger another one.
 */
export function reconcileBreakdowns(
  model: PurchaseInvoiceReviewModel,
  preview: PurchaseInvoiceReviewPreview,
  passThroughTaxIds: PassThroughTaxIds = NO_PASS_THROUGH,
): PurchaseInvoiceReviewModel {
  const current = new Map(model.taxBreakdowns.map((row) => [row.key, row]));
  const rows: ReviewBreakdownModel[] = preview.taxBreakdowns.map((derived) => ({
    key: derived.key,
    taxId: derived.taxId ?? null,
    label: derived.label ?? null,
    percentage: derived.percentage ?? null,
    base: derived.base,
    // Manual off: the amount is the calculated one (base x percentage), whatever was typed before.
    amount:
      !model.hasManualTaxAmounts || isPassThroughRow(derived, passThroughTaxIds)
        ? derived.amount
        : current.has(derived.key)
          ? current.get(derived.key)!.amount
          : derived.amount,
  }));
  const unchanged =
    rows.length === model.taxBreakdowns.length &&
    rows.every((row, index) => {
      const previous = model.taxBreakdowns[index];

      return previous.key === row.key && previous.amount === row.amount;
    });

  return unchanged ? model : { ...model, taxBreakdowns: rows };
}

/**
 * Writes what the preview derived for each line back into the model: the line amount and the
 * discount figure the person did NOT write (the one named by `discountSource` is never replaced,
 * so typing is not rewritten under the cursor). None of these is sent, so the write cannot trigger
 * another preview; when nothing changes the same model comes back. A line the preview omits (e.g.
 * one added after the request left) is kept.
 */
export function reconcilePositionAmounts(
  model: PurchaseInvoiceReviewModel,
  preview: PurchaseInvoiceReviewPreview,
): PurchaseInvoiceReviewModel {
  const derivedById = new Map(preview.positions.map((derived) => [derived.id, derived]));
  let changed = false;

  const positions = model.positions.map((position) => {
    const derived = derivedById.get(position.id);
    if (!derived) return position;

    const isPercent = position.discountSource === 'percent';
    const next: ReviewPositionModel = {
      ...position,
      positionTotal: derived.positionTotal,
      discountPercent: isPercent ? position.discountPercent : derived.discountPercent,
      discountAmount: isPercent ? derived.discountAmount : position.discountAmount,
    };
    const isSame =
      next.positionTotal === position.positionTotal &&
      next.discountPercent === position.discountPercent &&
      next.discountAmount === position.discountAmount;
    changed ||= !isSame;

    return isSame ? position : next;
  });

  return changed ? { ...model, positions } : model;
}

export interface LineColumns {
  /** The quantity and unit price columns. */
  quantityPrice: boolean;
  /** The discount percent and discount amount columns. */
  discount: boolean;
}

type LineDiscount = Pick<ReviewPositionModel, 'discountPercent' | 'discountAmount'>;

const hasDiscount = ({ discountPercent, discountAmount }: LineDiscount): boolean =>
  (discountPercent ?? 0) !== 0 || (discountAmount ?? 0) !== 0;

/**
 * The optional columns the invoice needs: quantity and unit price when a line has a quantity other
 * than 1 or a discount, and the discount columns when a line has a discount.
 */
export function detectLineColumns(
  positions: ReadonlyArray<Pick<ReviewPositionModel, 'quantity'> & LineDiscount>,
): LineColumns {
  const discount = positions.some(hasDiscount);

  return { discount, quantityPrice: discount || positions.some(({ quantity }) => quantity !== 1) };
}

const AMOUNT_FORMAT = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: true,
});

/** The translation key of a field code: `totalAmount` reads `...TotalAmount`. */
export function fieldLabelKey(field: string): string {
  return `business-partner-portal.purchase-invoice-header.${field.charAt(0).toUpperCase()}${field.slice(1)}`;
}

/** Display only: the figure was derived by the backend, this just writes it. */
export function formatAmount(value: number | null | undefined): string {
  return value == null ? '' : AMOUNT_FORMAT.format(value);
}

const OPERATOR_SIGN: Record<string, string> = { add: '+', subtract: '−' };

/**
 * The operation of a rejected value (`OPERATION_INVALID`) as the reviewer reads it:
 * `191,21 − 21,34 = 169,87`. A `none` reads with every operand and its result. Empty text when the
 * operation cannot be shown. Display only: the code already checked the arithmetic.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-082
 */
export function describeDoubtOperation(
  operator: string,
  operands: readonly string[],
  result: number | string,
): string {
  const figures = operands.map((operand) =>
    Number.isFinite(Number(operand)) ? formatAmount(Number(operand)) : operand,
  );
  const resultText = formatAmount(Number(result));

  if (operator === 'none') {
    return [...figures, `= ${resultText}`].join(' ');
  }

  const sign = OPERATOR_SIGN[operator];

  if (!sign || figures.length === 0) {
    return '';
  }

  return `${figures.join(` ${sign} `)} = ${resultText}`;
}

/**
 * The billing address that decides the tax catalog of a supplier: the primary one if any, else the
 * first. The addresses arrive already filtered (active, BILLING) and ordered by `rowId` ascending.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-063
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-079
 */
export function selectBillingAddress(
  addresses: BusinessPartnerPortalPartnerAddress[],
): BusinessPartnerPortalPartnerAddress | null {
  return addresses.find(({ isPrimary }) => isPrimary) ?? addresses[0] ?? null;
}
