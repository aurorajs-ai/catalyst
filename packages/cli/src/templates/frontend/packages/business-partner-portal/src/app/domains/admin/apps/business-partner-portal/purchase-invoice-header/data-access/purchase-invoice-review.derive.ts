/**
 * Pure mapping between the loaded purchase invoice, the edit model of the review screen and the
 * payloads of the preview and save operations.
 *
 * The frontend never derives an amount: the line taxes, the breakdown rows, the subtotal, the tax
 * amount and the expected total all come back from the backend preview, which computes them with
 * the same function the save uses. What leaves from here is what the reviewer decided (texts,
 * dates, ids, line totals, the taxes a line carries, typed breakdown amounts in manual mode) and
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

export interface ReviewPositionModel {
  /** Client-generated UUID; it identifies the stored row when it exists. */
  id: string;
  /** Order of the line; the payload lists the lines sorted by it. */
  positionNumber: number;
  description: string;
  /** Read-only on this screen: neither quantity, unit price nor product code is sent. */
  productCode: string | null;
  quantity: number | null;
  unitPrice: number | null;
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
    positionTotal: number;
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
        quantity: position.quantity ?? null,
        unitPrice: position.unitPrice ?? null,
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
      positionTotal: position.positionTotal,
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
      positionTotal: position.positionTotal,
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

/**
 * The flow actions the detail offers for an invoice, decided by its state code and issues alone.
 * The screen never decides the target state of a reprocess nor checks permissions: the backend does.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-042
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-056
 */
export function flowActionsOf(
  invoice: BusinessPartnerPortalPurchaseInvoiceHeader | null | undefined,
): ReviewFlowAction[] {
  const stateCode = invoice?.state?.code;

  if (stateCode === 'IN_REVIEW') {
    const issues = invoice?.issues ?? [];
    const actions: ReviewFlowAction[] = ['REPROCESS'];

    if (issues.includes('DUPLICATED')) actions.push('ACCEPT_DUPLICATE');
    // A doubtful document read without a failed extraction and with a supplier assigned: the
    // reviewer can vouch for the key fields instead of asking step 2 again.
    if (
      issues.includes('DOUBTFUL_DOCUMENT') &&
      !issues.includes('EXTRACTION_FAILED') &&
      invoice?.businessPartnerId != null
    ) {
      actions.push('ACCEPT_REVIEW');
    }

    return actions;
  }
  if (stateCode === 'ERROR') return ['REPROCESS'];
  if (stateCode === 'BLOCKED') return ['RELEASE_HOLD'];

  return [];
}

/** Renumbers the lines 1..n in their current array order: that order is what the save stores. */
function renumbered(positions: ReviewPositionModel[]): ReviewPositionModel[] {
  return positions.map((position, index) => ({ ...position, positionNumber: index + 1 }));
}

const sortedPositions = (model: PurchaseInvoiceReviewModel): ReviewPositionModel[] =>
  [...model.positions].sort(byPositionNumber);

/** A line added on this screen is stored with the defaults of its read-only columns. */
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

const AMOUNT_FORMAT = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: true,
});

/** Display only: the figure was derived by the backend, this just writes it. */
export function formatAmount(value: number | null | undefined): string {
  return value == null ? '' : AMOUNT_FORMAT.format(value);
}

/** A reason why the invoice is doubtful, as the preview reports it (`DOUBT_REASON` warning). */
export interface DoubtReasonView {
  code: string;
  detail: Record<string, unknown>;
}

/** The operation a reconciliation action declared: the code checked it before applying the action. */
export interface ReconciliationOperationView {
  operands: number[];
  operator: string;
  result: number;
}

export interface ReconciliationActionView {
  field: string;
  kind: string;
  from: string | number | null;
  to: string | number | null;
  operation: ReconciliationOperationView | null;
  evidence: string[];
  explanation: string;
  outcome: string;
}

/** The latest step 2 reconciliation of the invoice, read from its trace. */
export interface ReconciliationView {
  model: string | null;
  promptVersion: string | null;
  reconciled: boolean;
  humanReviewReason: string | null;
  actions: ReconciliationActionView[];
}

type InvoiceTrace = NonNullable<
  NonNullable<BusinessPartnerPortalPurchaseInvoiceHeader['traces']>[number]
>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const textOrNull = (value: unknown): string | null => (typeof value === 'string' ? value : null);

const scalarOrNull = (value: unknown): string | number | null =>
  typeof value === 'string' || typeof value === 'number' ? value : null;

function toOperation(value: unknown): ReconciliationOperationView | null {
  if (!isRecord(value) || !Array.isArray(value['operands'])) return null;

  return {
    operands: value['operands'].filter((operand): operand is number => typeof operand === 'number'),
    operator: textOrNull(value['operator']) ?? 'none',
    result: typeof value['result'] === 'number' ? value['result'] : 0,
  };
}

function toAction(value: unknown): ReconciliationActionView | null {
  if (!isRecord(value) || typeof value['field'] !== 'string') return null;

  return {
    field: value['field'],
    kind: textOrNull(value['kind']) ?? '',
    from: scalarOrNull(value['from']),
    to: scalarOrNull(value['to']),
    operation: toOperation(value['operation']),
    evidence: Array.isArray(value['evidence'])
      ? value['evidence'].filter((item): item is string => typeof item === 'string')
      : [],
    explanation: textOrNull(value['explanation']) ?? '',
    outcome: textOrNull(value['outcome']) ?? '',
  };
}

/**
 * The actions of the latest `EXTRACTION_STEP_TWO_RECONCILED` trace of the already loaded traces
 * (latest by time, then by row id), or null when there is none. The screen only shows it: it never
 * reads the trace to decide anything and never computes an amount.
 */
export function reconciliationOf(
  traces: ReadonlyArray<InvoiceTrace | null> | null | undefined,
): ReconciliationView | null {
  const latest = (traces ?? [])
    .filter(
      (trace): trace is InvoiceTrace => trace?.eventType === 'EXTRACTION_STEP_TWO_RECONCILED',
    )
    .reduce<InvoiceTrace | null>((best, trace) => {
      if (!best) return trace;
      const byTime = String(trace.createdAt ?? '').localeCompare(String(best.createdAt ?? ''));

      return byTime > 0 || (byTime === 0 && (trace.rowId ?? 0) > (best.rowId ?? 0)) ? trace : best;
    }, null);

  if (!latest) return null;

  const detail = isRecord(latest.detail) ? latest.detail : {};

  return {
    model: textOrNull(detail['model']),
    promptVersion: textOrNull(detail['promptVersion']),
    reconciled: detail['reconciled'] === true,
    humanReviewReason: textOrNull(detail['humanReviewReason']),
    actions: (Array.isArray(detail['actions']) ? detail['actions'] : [])
      .map(toAction)
      .filter((action): action is ReconciliationActionView => action !== null),
  };
}

const OPERATOR_SIGN: Record<string, string> = { add: '+', subtract: '−' };

/** `a − b = r`: the arithmetic of an action as the reviewer reads it. Empty without an operation. */
export function formatReconciliationOperation(
  operation: ReconciliationOperationView | null,
): string {
  if (!operation) return '';

  const sign = OPERATOR_SIGN[operation.operator] ?? '';

  return `${operation.operands.join(` ${sign} `)} = ${operation.result}`;
}

/** The `DOUBT_REASON` warnings of the preview: each with its reason code and its figures. */
export function doubtReasonsOf(
  warnings: ReadonlyArray<PurchaseInvoiceReviewWarning>,
): DoubtReasonView[] {
  const reasons: DoubtReasonView[] = [];

  for (const warning of warnings) {
    if (warning.code !== 'DOUBT_REASON' || !isRecord(warning.detail)) continue;

    const { code, ...detail } = warning.detail;
    if (typeof code === 'string') reasons.push({ code, detail });
  }

  return reasons;
}
