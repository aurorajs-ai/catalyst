import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { businessPartnerPortalLineAmountColumns } from '../purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.js';
import { businessPartnerPortalReconcileInvoiceLineAmounts } from '../purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.js';
import { businessPartnerPortalLineTaxAmount } from '../purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.js';
import { businessPartnerPortalSignedTaxContribution } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.js';
import {
  BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE as LINE_SCALE,
  businessPartnerPortalRoundAmount as round,
} from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';
import {
  BUSINESS_PARTNER_PORTAL_LINE_TAX_REJECTION_CAUSE as CAUSE,
  type BusinessPartnerPortalLineTaxCorrection,
  type BusinessPartnerPortalLineTaxRejectionCause,
} from './business-partner-portal-extraction-doubt.types.js';
import type { BusinessPartnerPortalExtractionStepTwoTolerances } from './business-partner-portal-extraction-step-two-line-tax.types.js';
import type { BusinessPartnerPortalPrintedInvoiceFigures } from './business-partner-portal-read-printed-invoice-figures.function.js';

/** A stored position as the validation compares it, next to what step 1 stored for it. */
export interface BusinessPartnerPortalLineTaxPosition {
  positionNumber: number;
  positionTotal: number;
  /** The tax percentage the position carries now; null when it carries none. */
  taxRate: number | null;
  /** What step 1 stored; null when the snapshot does not have it. A different current value is a human correction. */
  stepOnePositionTotal: number | null;
  stepOneTaxRate: number | null;
}

export interface BusinessPartnerPortalValidateLineTaxCorrectionsInput {
  corrections: readonly BusinessPartnerPortalLineTaxCorrection[];
  /** The purchase taxes of the supplier country; null when the invoice has no located supplier. */
  catalog: readonly BusinessPartnerPortalPurchaseTax[] | null;
  printed: BusinessPartnerPortalPrintedInvoiceFigures | null;
  tolerances: BusinessPartnerPortalExtractionStepTwoTolerances;
  positions: readonly BusinessPartnerPortalLineTaxPosition[];
}

/** What to write on one position; a null block is left as it is. */
export interface BusinessPartnerPortalLineTaxPositionChange {
  positionNumber: number;
  tax: { from: number | null; to: number | null } | null;
  columns: {
    unitPrice: number;
    subtotal: number;
    discountAmount: number;
    discountPercent: number;
    positionTotal: number;
  } | null;
  /**
   * The amount the tax row ends with: the resulting position total x the resulting percentage;
   * null when the position ends without a tax (BR-BPP-SUPPLIER-DOCUMENT-042).
   */
  taxAmount: number | null;
}

export type BusinessPartnerPortalValidateLineTaxCorrectionsResult =
  | { isApplied: true; positions: BusinessPartnerPortalLineTaxPositionChange[] }
  | {
      isApplied: false;
      cause: BusinessPartnerPortalLineTaxRejectionCause;
      detail: string | null;
    };

const rejected = (
  cause: BusinessPartnerPortalLineTaxRejectionCause,
  detail: string | null,
): BusinessPartnerPortalValidateLineTaxCorrectionsResult => ({ isApplied: false, cause, detail });

// A line without rate and a 0 % one are the same exempt base in the printed summary.
const rateKey = (rate: number | null): number => (rate === null ? 0 : round(rate));

/**
 * Validates the line tax corrections the doubt review proposed and, when they hold, returns what to
 * write. It is all or nothing: every condition below must hold or nothing is applied.
 *
 * 1. The invoice has a supplier with a billing address (the catalog exists).
 * 2. Every proposed percentage exists in the catalog of the supplier country (a line can also be
 *    left without tax, `to` null).
 * 3. The conversion to net is repeated with the PRINTED amounts of the raw step 1 answer, the
 *    corrected rate on the corrected lines and the stored rate on the others, because the stored
 *    positions already hold converted amounts; it must match.
 * 4. The base of each rate equals its printed summary row within the row tolerance of the legal
 *    entity (a line without rate or at 0 % belongs to the exempt row).
 * 5. Base + tax equals the printed total within the total tolerance, the base being the sum of
 *    the 4-decimal line values rounded to cents once; a withholding row subtracts whatever sign
 *    it was printed with (BR-BPP-PURCHASE-INVOICE-HEADER-074).
 * 6. No position it would change was corrected by a person after step 1.
 *
 * A review that proposes nothing is applied with no change, without any of the conditions.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-SUPPLIER-DOCUMENT-041
 * @rule BR-BPP-SUPPLIER-DOCUMENT-042
 * @rule BR-BPP-SUPPLIER-DOCUMENT-043
 */
export function businessPartnerPortalValidateLineTaxCorrections(
  input: BusinessPartnerPortalValidateLineTaxCorrectionsInput,
): BusinessPartnerPortalValidateLineTaxCorrectionsResult {
  const { corrections, catalog, printed, tolerances, positions } = input;

  if (corrections.length === 0) return { isApplied: true, positions: [] };
  if (!catalog) return rejected(CAUSE.NO_SUPPLIER, null);
  if (!printed) return rejected(CAUSE.NO_PRINTED_FIGURES, null);
  if (printed.lines.length !== positions.length) {
    return rejected(
      CAUSE.NO_PRINTED_FIGURES,
      `The document prints ${printed.lines.length} lines and the invoice has ${positions.length} positions.`,
    );
  }

  const catalogRates = new Set(catalog.map(({ percentage }) => round(percentage)));
  const proposed = new Map<number, number | null>();

  for (const { positionNumber, to } of corrections) {
    if (!positions.some((position) => position.positionNumber === positionNumber)) {
      return rejected(CAUSE.UNKNOWN_POSITION, `Position ${positionNumber} does not exist.`);
    }
    if (to !== null && !catalogRates.has(round(to))) {
      return rejected(
        CAUSE.TAX_NOT_IN_CATALOG,
        `${to} % is not in the tax catalog of the supplier country (position ${positionNumber}).`,
      );
    }
    proposed.set(positionNumber, to);
  }

  // A line without a correction keeps the rate it stores now, so the set validated is the one left
  // in the database (the printed rate can be absent when creation deduced the stored one).
  const correctedRates = printed.lines.map((_line, index) =>
    proposed.has(index + 1)
      ? proposed.get(index + 1)!
      : (positions.find(({ positionNumber }) => positionNumber === index + 1)?.taxRate ?? null),
  );
  const reconciliation = businessPartnerPortalReconcileInvoiceLineAmounts({
    lines: printed.lines.map((line, index) => ({
      amount: line.amount,
      taxRate: correctedRates[index]!,
    })),
    subtotal: printed.subtotal,
    total: printed.total,
    tolerance: tolerances.totalAmountTolerance,
    printedTaxes: printed.taxes,
  });

  if (reconciliation.reading === 'UNMATCHED') {
    return rejected(
      CAUSE.CONVERSION_UNMATCHED,
      'With the corrected rates the lines add up to neither the printed subtotal nor the total.',
    );
  }

  const rowBaseMismatch = findRowBaseMismatch({
    amounts: reconciliation.amounts,
    correctedRates,
    printedTaxes: printed.taxes,
    tolerance: tolerances.rowAmountTolerance,
  });

  if (rowBaseMismatch) {
    return rejected(CAUSE.ROW_BASE_MISMATCH, rowBaseMismatch);
  }

  // The 4-decimal line values are summed and rounded to cents once, like the invoice footer.
  const base = round(
    reconciliation.amounts.reduce<number>((acc, amount) => acc + (amount ?? 0), 0),
  );
  const taxAmount = printed.taxes.reduce(
    (acc, row) =>
      acc +
      (row.taxAmount === null
        ? 0
        : businessPartnerPortalSignedTaxContribution(
            row.taxAmount,
            row.taxableAmount,
            row.kind === 'WITHHOLDING',
          )),
    0,
  );

  if (
    printed.total === null ||
    Math.abs(round(base + taxAmount - printed.total)) > tolerances.totalAmountTolerance
  ) {
    return rejected(
      CAUSE.TOTAL_MISMATCH,
      `Base ${round(base)} + tax ${round(taxAmount)} is not the printed total ${printed.total}.`,
    );
  }

  const changes: BusinessPartnerPortalLineTaxPositionChange[] = [];

  for (const [index, line] of printed.lines.entries()) {
    const positionNumber = index + 1;
    const position = positions.find((candidate) => candidate.positionNumber === positionNumber)!;
    const columns = businessPartnerPortalLineAmountColumns({
      line,
      amount: reconciliation.amounts[index] ?? null,
      isConverted: reconciliation.converted[index]!,
    });
    const isAmountChanged =
      round(columns.positionTotal, LINE_SCALE) !== round(position.positionTotal, LINE_SCALE);
    const to = proposed.get(positionNumber);
    const isTaxChanged = proposed.has(positionNumber) && !sameRate(to ?? null, position.taxRate);

    if (!isAmountChanged && !isTaxChanged) continue;

    if (isHumanCorrected(position)) {
      return rejected(
        CAUSE.HUMAN_CORRECTION,
        `Position ${positionNumber} was corrected by a person after step 1.`,
      );
    }

    const resultingPercentage = isTaxChanged ? (to ?? null) : position.taxRate;
    const resultingPositionTotal = isAmountChanged ? columns.positionTotal : position.positionTotal;

    changes.push({
      positionNumber,
      tax: isTaxChanged ? { from: position.taxRate, to: to ?? null } : null,
      columns: isAmountChanged
        ? {
            unitPrice: columns.unitPrice,
            subtotal: columns.subtotal,
            discountAmount: columns.discountAmount,
            discountPercent: columns.discountPercent,
            positionTotal: columns.positionTotal,
          }
        : null,
      taxAmount:
        resultingPercentage === null
          ? null
          : businessPartnerPortalLineTaxAmount(resultingPositionTotal, resultingPercentage),
    });
  }

  return { isApplied: true, positions: changes };
}

/**
 * Checks that the base of each rate, summed over the converted lines, matches its printed summary
 * row within `tolerance`. Returns the detail of the first rate that does not, null when all hold.
 */
function findRowBaseMismatch(input: {
  amounts: readonly (number | null)[];
  correctedRates: readonly (number | null)[];
  printedTaxes: BusinessPartnerPortalPrintedInvoiceFigures['taxes'];
  tolerance: number;
}): string | null {
  const basesOfLines = new Map<number, number>();
  input.amounts.forEach((amount, index) => {
    const key = rateKey(input.correctedRates[index]!);
    basesOfLines.set(key, (basesOfLines.get(key) ?? 0) + (amount ?? 0));
  });
  const basesOfSummary = new Map<number, number>();
  for (const row of input.printedTaxes.filter(({ kind }) => kind === 'TAX')) {
    const key = rateKey(row.rate);
    basesOfSummary.set(key, (basesOfSummary.get(key) ?? 0) + (row.taxableAmount ?? 0));
  }

  for (const key of new Set([...basesOfLines.keys(), ...basesOfSummary.keys()])) {
    const lines = round(basesOfLines.get(key) ?? 0);
    const summary = round(basesOfSummary.get(key) ?? 0);

    if (Math.abs(round(lines - summary)) > input.tolerance) {
      return `Rate ${key} %: the lines add up to ${lines} and the printed summary row says ${summary}.`;
    }
  }

  return null;
}

function sameRate(a: number | null, b: number | null): boolean {
  return a === null || b === null ? a === b : round(a) === round(b);
}

function isHumanCorrected(position: BusinessPartnerPortalLineTaxPosition): boolean {
  const isTotalCorrected =
    position.stepOnePositionTotal !== null &&
    round(position.stepOnePositionTotal, LINE_SCALE) !== round(position.positionTotal, LINE_SCALE);

  return isTotalCorrected || !sameRate(position.stepOneTaxRate, position.taxRate);
}
