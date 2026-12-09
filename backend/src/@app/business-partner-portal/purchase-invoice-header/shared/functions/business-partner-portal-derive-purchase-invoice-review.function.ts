import {
  BusinessPartnerPortalPurchaseInvoiceHeaderPreviewLegalEntityTinVerdictEnum as LegalEntityTinVerdict,
  BusinessPartnerPortalPurchaseInvoiceHeaderPreviewTinVerdictEnum as TinVerdict,
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum as TraceEventType,
  BusinessPartnerPortalPurchaseInvoiceReviewWarningCodeEnum as WarningCode,
} from '@api/graphql.js';
import {
  BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_ACTION_KIND,
  type BusinessPartnerPortalDoubtReason,
  type BusinessPartnerPortalDoubtReviewAction,
  type BusinessPartnerPortalExtractedDoubt,
} from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt.types.js';
import {
  businessPartnerPortalTinKeys,
  businessPartnerPortalTinsMatch,
} from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.js';
import { businessPartnerPortalGroupedLinesSubtotal } from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.js';
import { businessPartnerPortalLineTaxAmount } from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.js';
import {
  businessPartnerPortalPurchaseInvoiceTaxContribution,
  type BusinessPartnerPortalPurchaseInvoiceTaxRulesInput,
  businessPartnerPortalValidatePurchaseInvoiceTaxes,
} from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.js';
import {
  BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE as LINE_SCALE,
  businessPartnerPortalRoundAmount as round,
} from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';
import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import type { BusinessPartnerPortalPurchaseInvoiceLineAmounts } from './business-partner-portal-compute-purchase-invoice-line-amounts.function.js';

const PASS_THROUGH_CATEGORY = 'PASS_THROUGH';
// Float noise of a difference of two cents-rounded amounts: 21.02 - 21 is 0.0199999..., not 0.02.
const AMOUNT_EPSILON = 1e-9;

/** Stored line tax: where an unmatched read (no `taxId`) keeps its percentage and label. */
export interface BusinessPartnerPortalDeriveStoredPositionTax {
  id: string;
  taxId: string | null;
  percentage: number | null;
  label: string | null;
}

/** Stored breakdown row: the source of a manual amount that the payload does not carry. */
export interface BusinessPartnerPortalDeriveStoredBreakdown {
  taxId: string | null;
  percentage: number | null;
  label: string | null;
  amount: number | null;
}

/** A breakdown row as the document read it: every figure is null when the document gave none. */
export interface BusinessPartnerPortalDeriveReadBreakdown {
  taxId: string | null;
  label: string | null;
  percentage: number | null;
  base: number | null;
  amount: number | null;
}

export interface BusinessPartnerPortalDerivePurchaseInvoiceReviewInput {
  header: {
    hasManualTaxAmounts: boolean;
    fiscalPositionId: string | null;
    /** The total the document read (null when there is no snapshot): only the warning compares it. */
    readTotalAmount: number | null;
  };
  /**
   * The edited lines, with the amounts the server already computed from the quantity, unit price and
   * discount the client sent (`businessPartnerPortalComputePurchaseInvoiceLineAmounts`); the client
   * sends which taxes a line carries, never a percentage or an amount.
   */
  positions: ({
    id: string;
    taxes: { id: string; taxId: string | null }[];
  } & BusinessPartnerPortalPurchaseInvoiceLineAmounts)[];
  /** Amounts typed per breakdown row key; used only in manual mode. */
  manualAmounts: { key: string; amount: number }[];
  stored: {
    positionTaxes: BusinessPartnerPortalDeriveStoredPositionTax[];
    breakdowns: BusinessPartnerPortalDeriveStoredBreakdown[];
  };
  /** The breakdown rows the document read: the extraction snapshot, else the stored rows. */
  readBreakdowns: BusinessPartnerPortalDeriveReadBreakdown[];
  legalEntity: BusinessPartnerPortalPurchaseInvoiceTaxRulesInput['legalEntity'];
  /**
   * The territory of the effective supplier; `null` when the invoice has none, which means the tax
   * control does not run (no country to match against) and raises no TAX_* warning.
   */
  supplier: BusinessPartnerPortalPurchaseInvoiceTaxRulesInput['supplier'] | null;
  /** Active purchase-side taxes of the country of the supplier; empty without supplier or billing address. */
  catalog: BusinessPartnerPortalPurchaseTax[];
  /** Tax id read from the document and tax id of the selected supplier master; null when absent. */
  supplierTin: { read: string | null; master: string | null };
  /**
   * Whether the invoice has a legal entity, the customer tax id read from the document and the tax
   * id of the legal entity master; null when absent.
   */
  customerTin: { hasLegalEntity: boolean; read: string | null; master: string | null };
  /** Why the invoice is doubtful and the step 2 review of it, from the extraction snapshot. */
  doubt: BusinessPartnerPortalExtractedDoubt;
}

export interface BusinessPartnerPortalDerivedPositionTax {
  id: string;
  taxId: string | null;
  label: string | null;
  percentage: number | null;
  amount: number;
}

export interface BusinessPartnerPortalDerivedTaxBreakdown {
  /** The catalog `taxId`, or `UNMATCHED:<percentage>` for a row without a catalog tax. */
  key: string;
  taxId: string | null;
  label: string | null;
  percentage: number | null;
  base: number;
  amount: number;
}

/** A read breakdown row that no derived row explains: guidance for the reviewer, in no total. */
export interface BusinessPartnerPortalDerivedUnassignedReadBreakdown {
  label: string | null;
  percentage: number | null;
  base: number | null;
  amount: number | null;
}

export interface BusinessPartnerPortalDerivedWarning {
  code: WarningCode;
  /** `POSITION_TAX` or `TAX_BREAKDOWN` (whose `rowId` is the row key); null when the finding is global. */
  rowKind: 'POSITION_TAX' | 'TAX_BREAKDOWN' | null;
  rowId: string | null;
  detail: Record<string, string | number | boolean | string[] | null>;
}

export type BusinessPartnerPortalDerivedTinVerdict = TinVerdict;

export interface BusinessPartnerPortalDerivePurchaseInvoiceReviewResult {
  positions: ({
    id: string;
    taxes: BusinessPartnerPortalDerivedPositionTax[];
  } & BusinessPartnerPortalPurchaseInvoiceLineAmounts)[];
  taxBreakdowns: BusinessPartnerPortalDerivedTaxBreakdown[];
  unassignedReadTaxBreakdowns: BusinessPartnerPortalDerivedUnassignedReadBreakdown[];
  subtotal: number;
  taxAmount: number;
  /** Subtotal plus the signed breakdown rows: the total of the invoice, stored by the save. */
  totalAmount: number;
  warnings: BusinessPartnerPortalDerivedWarning[];
  supplierTin: {
    verdict: BusinessPartnerPortalDerivedTinVerdict;
    readTin: string | null;
    masterTin: string | null;
  };
  /** `WITHOUT_LEGAL_ENTITY` while neither the invoice nor the edit has one, else the comparison. */
  legalEntityTin: {
    verdict: LegalEntityTinVerdict;
    readTin: string | null;
    masterTin: string | null;
  };
}

/** Identity of a breakdown row across edits: the catalog tax, or the read percentage without one. */
export const businessPartnerPortalPurchaseInvoiceBreakdownKey = (
  taxId: string | null,
  percentage: number | null,
): string => taxId ?? `UNMATCHED:${percentage}`;

/** The findings of the tax validation, which names them with the trace event types it also records. */
const VALIDATION_WARNING_CODES: Partial<Record<TraceEventType, WarningCode>> = {
  [TraceEventType.TAX_UNMATCHED]: WarningCode.TAX_UNMATCHED,
  [TraceEventType.TAX_AMBIGUOUS]: WarningCode.TAX_AMBIGUOUS,
  [TraceEventType.TAX_AMOUNT_MISMATCH]: WarningCode.TAX_AMOUNT_MISMATCH,
  [TraceEventType.TOTAL_AMOUNT_MISMATCH]: WarningCode.TOTAL_AMOUNT_MISMATCH,
};

function warningCodeOfTrace(eventType: TraceEventType): WarningCode {
  const code = VALIDATION_WARNING_CODES[eventType];

  if (!code)
    throw new Error(`The tax validation emitted ${eventType}, which is not a review warning`);

  return code;
}

/**
 * The read rows no derived row explains. A derived row explains at most one read row, and the
 * criteria apply in order over the whole list so a stronger match is never taken by an earlier row:
 * the same catalog `taxId`; else the same percentage rounded as the derivation rounds; else, for a
 * read row with no percentage, a derived amount equal to the read one within `rowAmountTolerance`.
 */
function findUnassignedReadBreakdowns(
  readBreakdowns: BusinessPartnerPortalDeriveReadBreakdown[],
  derived: BusinessPartnerPortalDerivedTaxBreakdown[],
  rowAmountTolerance: number,
): BusinessPartnerPortalDeriveReadBreakdown[] {
  const free = new Set(derived.map((_, index) => index));
  const explained = new Set<number>();
  const criteria: ((
    read: BusinessPartnerPortalDeriveReadBreakdown,
    row: BusinessPartnerPortalDerivedTaxBreakdown,
  ) => boolean)[] = [
    (read, row) => read.taxId !== null && read.taxId === row.taxId,
    (read, row) =>
      read.percentage !== null &&
      row.percentage !== null &&
      round(read.percentage) === round(row.percentage),
    (read, row) =>
      read.percentage === null &&
      read.amount !== null &&
      Math.abs(round(row.amount) - round(read.amount)) <= rowAmountTolerance + AMOUNT_EPSILON,
  ];

  for (const matches of criteria) {
    readBreakdowns.forEach((read, readIndex) => {
      if (explained.has(readIndex)) return;

      const derivedIndex = [...free].find((index) => matches(read, derived[index]));

      if (derivedIndex === undefined) return;
      free.delete(derivedIndex);
      explained.add(readIndex);
    });
  }

  return readBreakdowns.filter((_, index) => !explained.has(index));
}

/**
 * Derives every amount of the purchase invoice review from what the reviewer edited, with no I/O,
 * so the preview and the save compute the same figures and a previewed invoice is stored as shown.
 *
 * Each line arrives with its computed amounts and leaves with them unchanged; the taxes and the
 * breakdown apply to its `positionTotal`, the amount after the discount.
 *
 * A line tax with a catalog `taxId` takes the catalog percentage (the client never sends one); a
 * tax without it keeps the stored percentage and label of its row. The line tax amount is the line
 * amount x percentage at 4 decimals (`businessPartnerPortalLineTaxAmount`). Line taxes group into
 * one breakdown row per key (the `taxId`, or `UNMATCHED:<percentage>`) with the sum of its lines as
 * base, rounded to cents once. Row amount: automatic mode is the unrounded sum of the group x
 * percentage, rounded to cents; manual mode is the amount typed for the key, else the stored amount of
 * the same key, else base x percentage. The row of a `PASS_THROUGH` tax is the exception: its
 * amount is its base in both modes, because a pass-through expense is added to the total as is.
 *
 * The subtotal (taxable base) is the sum of the per-type groups of the lines that carry no
 * `PASS_THROUGH` tax, each group rounded to cents once (`businessPartnerPortalGroupedLinesSubtotal`); `taxAmount` adds the
 * breakdown rows with the sign of the validation (the base of each row sets it, so a credit line
 * contributes negatively and its withholding positively); the expected total is
 * their sum and the read total is passed through untouched.
 *
 * Warnings are the findings of `businessPartnerPortalValidatePurchaseInvoiceTaxes` over the
 * derived rows (its catalog matches are ignored: the review stores none), plus a supplier tax id
 * mismatch. A line carrying a `PASS_THROUGH` tax is not handed to the validation, which compares
 * the sum of the lines with the subtotal; and its breakdown row is handed without percentage so the
 * row-amount rule (base x rate) does not apply to an amount that is not a rate.
 *
 * The read breakdown rows that no derived row explains come back apart (`unassignedReadTaxBreakdowns`)
 * with one invoice-level `UNASSIGNED_READ_TAX_BREAKDOWN` warning: they are guidance, in no total.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-003
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-011
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-074
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-018
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-082
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-079
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-084
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-085
 */
export function businessPartnerPortalDerivePurchaseInvoiceReview(
  input: BusinessPartnerPortalDerivePurchaseInvoiceReviewInput,
): BusinessPartnerPortalDerivePurchaseInvoiceReviewResult {
  const { header, stored, supplier, legalEntity, catalog } = input;
  const catalogById = new Map(catalog.map((tax) => [tax.id, tax]));
  const storedTaxById = new Map(stored.positionTaxes.map((row) => [row.id, row]));
  const storedBreakdownByKey = new Map(
    stored.breakdowns.map((row) => [
      businessPartnerPortalPurchaseInvoiceBreakdownKey(row.taxId, row.percentage),
      row,
    ]),
  );
  const manualAmountByKey = new Map(input.manualAmounts.map(({ key, amount }) => [key, amount]));

  const positions = input.positions.map((position) => {
    const taxes = position.taxes.map((positionTax): BusinessPartnerPortalDerivedPositionTax => {
      const catalogTax = positionTax.taxId ? catalogById.get(positionTax.taxId) : undefined;
      const storedTax = storedTaxById.get(positionTax.id);
      const percentage = catalogTax ? catalogTax.percentage : (storedTax?.percentage ?? null);

      return {
        id: positionTax.id,
        taxId: positionTax.taxId,
        label: catalogTax ? null : (storedTax?.label ?? null),
        percentage,
        amount:
          percentage === null
            ? 0
            : businessPartnerPortalLineTaxAmount(position.positionTotal, percentage),
      };
    });

    return {
      id: position.id,
      quantity: position.quantity,
      unitPrice: position.unitPrice,
      subtotal: position.subtotal,
      discountPercent: position.discountPercent,
      discountAmount: position.discountAmount,
      positionTotal: round(position.positionTotal, LINE_SCALE),
      taxes,
      isPassThrough: taxes.some(
        ({ taxId }) => taxId !== null && catalogById.get(taxId)?.category === PASS_THROUGH_CATEGORY,
      ),
    };
  });

  // `exactBase` is the sum of the 4-decimal line values; it is rounded to cents once, when the row
  // leaves, and the automatic amount starts from it, not from the cent base.
  const groups = new Map<
    string,
    Omit<BusinessPartnerPortalDerivedTaxBreakdown, 'amount' | 'base'> & {
      exactBase: number;
      isPassThrough: boolean;
    }
  >();

  for (const position of positions) {
    for (const tax of position.taxes) {
      const key = businessPartnerPortalPurchaseInvoiceBreakdownKey(tax.taxId, tax.percentage);
      const group = groups.get(key);

      if (group) {
        // Both addends have 4 decimals: rounding to 4 only drops the binary noise.
        group.exactBase = round(group.exactBase + position.positionTotal, LINE_SCALE);
        continue;
      }
      groups.set(key, {
        key,
        taxId: tax.taxId,
        label: tax.label ?? storedBreakdownByKey.get(key)?.label ?? null,
        percentage: tax.percentage,
        exactBase: position.positionTotal,
        isPassThrough:
          tax.taxId !== null && catalogById.get(tax.taxId)?.category === PASS_THROUGH_CATEGORY,
      });
    }
  }

  const taxBreakdowns = [...groups.values()].map(
    ({ isPassThrough, exactBase, ...group }): BusinessPartnerPortalDerivedTaxBreakdown => {
      const row = { ...group, base: round(exactBase) };
      const automatic =
        row.percentage === null ? 0 : round((exactBase * round(row.percentage)) / 100);
      const amount = isPassThrough
        ? row.base
        : header.hasManualTaxAmounts
          ? round(
              manualAmountByKey.get(row.key) ??
                storedBreakdownByKey.get(row.key)?.amount ??
                automatic,
            )
          : automatic;

      return { ...row, amount };
    },
  );

  // The invoice prints its subtotal as the sum of its per-type bases, each rounded once.
  const subtotal = businessPartnerPortalGroupedLinesSubtotal(
    positions.map(({ positionTotal, taxes }) => ({
      positionTotal,
      taxes: taxes.map(({ taxId, percentage }) => ({
        taxId,
        percentage,
        category: (taxId && catalogById.get(taxId)?.category) || null,
      })),
    })),
  );

  // Without a supplier or a legal entity the control does not run, as in `PROCESSING`: no matches,
  // no findings. Amounts still derive from the catalog.
  const validation =
    !supplier || !input.customerTin.hasLegalEntity
      ? { matches: [], traces: [] }
      : businessPartnerPortalValidatePurchaseInvoiceTaxes({
          // Without breakdown rows the validation uses `taxAmount` as the tax term, and then it is 0.
          header: {
            subtotal,
            // Without a read total the TOTAL check is dropped below; the value is never compared.
            totalAmount: header.readTotalAmount ?? 0,
            taxAmount: 0,
            fiscalPositionId: header.fiscalPositionId,
          },
          positions: positions
            .filter(({ isPassThrough }) => !isPassThrough)
            .map((position) => ({
              id: position.id,
              positionTotal: position.positionTotal,
              taxes: position.taxes.map((tax) => ({
                id: tax.id,
                taxId: tax.taxId,
                percentage: tax.percentage,
                amount: tax.amount,
              })),
            })),
          breakdowns: taxBreakdowns.map((row) => ({
            id: row.key,
            taxId: row.taxId,
            percentage: groups.get(row.key)!.isPassThrough ? null : row.percentage,
            base: row.base,
            amount: row.amount,
          })),
          supplier,
          legalEntity,
          catalog,
        });

  // A row without catalog tax counts as the single candidate the validation found for it, the same
  // tax it signs the total with, so the derived total and the total warning agree.
  const matchedTaxId = new Map(
    validation.matches
      .filter(({ rowKind }) => rowKind === 'TAX_BREAKDOWN')
      .map(({ rowId, taxId }) => [rowId, taxId]),
  );
  const taxAmount = round(
    taxBreakdowns.reduce((sum, row) => {
      const taxId = row.taxId ?? matchedTaxId.get(row.key) ?? null;

      return (
        sum +
        round(
          businessPartnerPortalPurchaseInvoiceTaxContribution(
            row.amount,
            row.base,
            taxId ? catalogById.get(taxId) : undefined,
          ),
        )
      );
    }, 0),
  );

  const warnings: BusinessPartnerPortalDerivedWarning[] = validation.traces
    .filter(({ detail }) => header.readTotalAmount !== null || detail.check !== 'TOTAL')
    .map(({ eventType, detail }) => ({
      code: warningCodeOfTrace(eventType),
      rowKind: (detail.rowKind as BusinessPartnerPortalDerivedWarning['rowKind']) ?? null,
      rowId: typeof detail.rowId === 'string' ? detail.rowId : null,
      detail,
    }));

  const unassigned = findUnassignedReadBreakdowns(
    input.readBreakdowns,
    taxBreakdowns,
    legalEntity.rowAmountTolerance,
  );

  if (unassigned.length > 0) {
    warnings.push({
      code: WarningCode.UNASSIGNED_READ_TAX_BREAKDOWN,
      rowKind: null,
      rowId: null,
      detail: { count: unassigned.length },
    });
  }

  const { read, master } = input.supplierTin;
  const hasVerdict =
    businessPartnerPortalTinKeys(read).length > 0 &&
    businessPartnerPortalTinKeys(master).length > 0;
  const verdict: BusinessPartnerPortalDerivedTinVerdict = !hasVerdict
    ? TinVerdict.NO_VERDICT
    : businessPartnerPortalTinsMatch(read, master)
      ? TinVerdict.MATCH
      : TinVerdict.MISMATCH;

  if (verdict === TinVerdict.MISMATCH) {
    warnings.push({
      code: WarningCode.SUPPLIER_TIN_MISMATCH,
      rowKind: null,
      rowId: null,
      detail: { readTin: read, supplierTin: master },
    });
  }

  const { hasLegalEntity, read: customerReadTin, master: legalEntityTin } = input.customerTin;
  let legalEntityVerdict: LegalEntityTinVerdict = LegalEntityTinVerdict.WITHOUT_LEGAL_ENTITY;

  if (!hasLegalEntity) {
    warnings.push({
      code: WarningCode.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY,
      rowKind: null,
      rowId: null,
      detail: { readTin: customerReadTin },
    });
  } else if (
    businessPartnerPortalTinKeys(customerReadTin).length === 0 ||
    businessPartnerPortalTinKeys(legalEntityTin).length === 0
  ) {
    legalEntityVerdict = LegalEntityTinVerdict.NO_VERDICT;
  } else if (businessPartnerPortalTinsMatch(customerReadTin, legalEntityTin)) {
    legalEntityVerdict = LegalEntityTinVerdict.MATCH;
  } else {
    legalEntityVerdict = LegalEntityTinVerdict.MISMATCH;
    warnings.push({
      code: WarningCode.LEGAL_ENTITY_TIN_MISMATCH,
      rowKind: null,
      rowId: null,
      detail: { readTin: customerReadTin, legalEntityTin },
    });
  }

  warnings.push(...doubtWarnings(input.doubt));

  return {
    positions: positions.map(({ isPassThrough: _isPassThrough, ...position }) => position),
    taxBreakdowns,
    unassignedReadTaxBreakdowns: unassigned.map(({ label, percentage, base, amount }) => ({
      label,
      percentage,
      base,
      amount,
    })),
    subtotal,
    taxAmount,
    totalAmount: round(subtotal + taxAmount),
    warnings,
    supplierTin: { verdict, readTin: read, masterTin: master },
    legalEntityTin: {
      verdict: legalEntityVerdict,
      readTin: customerReadTin,
      masterTin: hasLegalEntity ? legalEntityTin : null,
    },
  };
}

/**
 * The notices of the stored doubt: one per reason, with an unanswered reason folded into the one
 * it points at (one that points at nothing stays as its own notice), then one per action that
 * changes a value. An action on a field an OPERATION_INVALID reason rejected is left out: the
 * invoice keeps its value and the reason already says why.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-082
 */
function doubtWarnings(
  doubt: BusinessPartnerPortalExtractedDoubt,
): BusinessPartnerPortalDerivedWarning[] {
  const { reasons } = doubt;
  const isFolded = (
    reason: BusinessPartnerPortalDoubtReason,
  ): reason is Extract<BusinessPartnerPortalDoubtReason, { code: 'REASON_UNANSWERED' }> =>
    reason.code === 'REASON_UNANSWERED' && reasons[reason.reasonIndex] !== undefined;
  const unansweredIndexes = new Set(
    reasons.flatMap((reason) => (isFolded(reason) ? [reason.reasonIndex] : [])),
  );
  const rejectedFields = new Set(
    reasons.flatMap((reason) => (reason.code === 'OPERATION_INVALID' ? [reason.field] : [])),
  );

  const reasonWarnings = reasons.flatMap((reason, index) =>
    isFolded(reason)
      ? []
      : [
          {
            code: WarningCode.DOUBT_REASON,
            rowKind: null,
            rowId: null,
            detail: {
              ...doubtReasonDetail(reason),
              ...(unansweredIndexes.has(index) ? { unanswered: true } : {}),
            },
          },
        ],
  );
  const actionWarnings = (doubt.review?.actions ?? [])
    .filter((action) => isDoubtActionShown(action) && !rejectedFields.has(action.field))
    .map((action) => ({
      code: WarningCode.DOUBT_ACTION,
      rowKind: null,
      rowId: null,
      detail: { field: action.field, kind: action.kind, from: action.from, to: action.to },
    }));

  return [...reasonWarnings, ...actionWarnings];
}

// A warning detail holds scalars and lists of texts: the operands travel as texts. The code goes
// last so no figure can overwrite the `reason` the screen reads.
function doubtReasonDetail(
  reason: BusinessPartnerPortalDoubtReason,
): BusinessPartnerPortalDerivedWarning['detail'] {
  const { code, ...figures } = reason;

  if ('operands' in figures) {
    return { ...figures, reason: code, operands: figures.operands.map(String) };
  }

  return { ...figures, reason: code };
}

/**
 * An action is shown only when it changes a value: a `confirm`, or one whose `from` and `to` are
 * equal once trimmed (both null included), says nothing the person needs. The full review stays
 * in the trace.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-082
 */
function isDoubtActionShown(action: BusinessPartnerPortalDoubtReviewAction): boolean {
  return (
    action.kind !== BUSINESS_PARTNER_PORTAL_DOUBT_REVIEW_ACTION_KIND.CONFIRM &&
    (action.from?.trim() ?? null) !== (action.to?.trim() ?? null)
  );
}
