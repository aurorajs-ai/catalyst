import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum as EventType } from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseTax } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { businessPartnerPortalGroupedLinesSubtotal } from './business-partner-portal-grouped-lines-subtotal.function.js';
import {
  BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE as LINE_SCALE,
  businessPartnerPortalRoundAmount as round,
} from './business-partner-portal-round-amount.function.js';

export type BusinessPartnerPortalPurchaseInvoiceTaxRowKind = 'POSITION_TAX' | 'TAX_BREAKDOWN';

export interface BusinessPartnerPortalPurchaseInvoiceTaxRulesInput {
  header: {
    subtotal: number;
    totalAmount: number;
    /** Tax term of the total check when the invoice has no breakdown rows. */
    taxAmount: number;
    fiscalPositionId: string | null;
  };
  /**
   * `positionTotal` is the net amount of the line as printed: the base of its taxes. A row with a
   * stored `taxId` keeps it (see the rules below).
   */
  positions: {
    id: string;
    positionTotal: number;
    taxes: {
      id: string;
      taxId: string | null;
      percentage: number | null;
      amount: number | null;
    }[];
  }[];
  breakdowns: {
    id: string;
    taxId: string | null;
    percentage: number | null;
    base: number | null;
    amount: number | null;
  }[];
  /** The territory the supplier is located in; the legal entity only contributes tolerances and flags. */
  supplier: { administrativeAreaLevel1Id: string | null };
  legalEntity: {
    sendWithUnmatchedTaxes: boolean;
    sendWithAmbiguousTaxes: boolean;
    rowAmountTolerance: number;
    totalAmountTolerance: number;
  };
  /** Active purchase-side taxes of the country of the supplier, regional ones included. */
  catalog: BusinessPartnerPortalPurchaseTax[];
}

export interface BusinessPartnerPortalPurchaseInvoiceTaxMatch {
  rowKind: BusinessPartnerPortalPurchaseInvoiceTaxRowKind;
  rowId: string;
  /** The catalog tax of the row; null when it has no single candidate. */
  taxId: string | null;
}

export interface BusinessPartnerPortalPurchaseInvoiceTaxTrace {
  eventType: EventType;
  detail: Record<string, string | number | boolean | string[] | null>;
}

export interface BusinessPartnerPortalPurchaseInvoiceTaxRulesResult {
  matches: BusinessPartnerPortalPurchaseInvoiceTaxMatch[];
  /** One row per finding, to be written to the invoice trace. */
  traces: BusinessPartnerPortalPurchaseInvoiceTaxTrace[];
  /** True when some finding sends the invoice to review (an unmatched or ambiguous tax sent anyway does not). */
  requiresReview: boolean;
}

/** Categories whose rows reduce the total whatever sign the OCR read. */
export const WITHHOLDING_CATEGORIES: ReadonlySet<string> = new Set([
  'WITHHOLDING',
  'RENTAL_WITHHOLDING',
]);

interface TaxRow {
  rowKind: BusinessPartnerPortalPurchaseInvoiceTaxRowKind;
  rowId: string;
  storedTaxId: string | null;
  percentage: number | null;
  base: number | null;
  amount: number | null;
}

/**
 * The territorial selection of a set of catalog taxes: the ones that are not withholdings come
 * from the supplier region when the set has any for it and from the national ones otherwise;
 * the national withholdings (no region) are always added, so a regional tax does not hide them.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-079
 */
export function businessPartnerPortalSelectTerritorialTaxes(
  taxes: BusinessPartnerPortalPurchaseTax[],
  administrativeAreaLevel1Id: string | null,
): BusinessPartnerPortalPurchaseTax[] {
  const regional = administrativeAreaLevel1Id
    ? taxes.filter((tax) => tax.administrativeAreaLevel1Id === administrativeAreaLevel1Id)
    : [];
  const national = taxes.filter((tax) => tax.administrativeAreaLevel1Id === null);
  const nationalWithholdings = national.filter((tax) => WITHHOLDING_CATEGORIES.has(tax.category));
  const territorial = regional.length > 0 ? regional : national;

  return [...new Set([...territorial, ...nationalWithholdings])];
}

/**
 * Candidates of one read percentage: the catalog taxes with that percentage (rounded to two
 * decimals). Taxes that are not withholdings come from the supplier region when the catalog
 * has any for it and from the national ones otherwise. The national withholdings (category
 * WITHHOLDING or RENTAL_WITHHOLDING, no region) are always added, so a regional tax at the same
 * rate does not hide them. The fiscal position of the invoice, when it has one, then narrows the
 * combined set. A read amount of the OPPOSITE sign of the row base keeps only the withholdings;
 * the same sign, a zero or missing amount, or a missing or zero base keeps every candidate.
 */
function candidatesOf(
  percentage: number,
  amount: number | null,
  base: number | null,
  { catalog, supplier, header }: BusinessPartnerPortalPurchaseInvoiceTaxRulesInput,
): BusinessPartnerPortalPurchaseTax[] {
  const read = round(percentage);
  const sameRate = catalog.filter((tax) => round(tax.percentage) === read);
  const combined = businessPartnerPortalSelectTerritorialTaxes(
    sameRate,
    supplier.administrativeAreaLevel1Id,
  );

  const oppositeSign =
    amount !== null && base !== null && Math.sign(round(amount)) * Math.sign(round(base)) < 0;
  const bySign = oppositeSign
    ? combined.filter((tax) => WITHHOLDING_CATEGORIES.has(tax.category))
    : combined;

  return header.fiscalPositionId
    ? bySign.filter((tax) => tax.fiscalPositionIds.includes(header.fiscalPositionId!))
    : bySign;
}

/**
 * What a breakdown row adds to the invoice total: the base gives the sign and the read amount only
 * the magnitude, so a credit line (negative base) is signed like an invoice line. A catalog tax adds
 * `sign(base) x |amount|` and a withholding `-sign(base) x |amount|`. A row without catalog tax adds
 * its amount as read; a missing or zero base gives no sign, so there a withholding subtracts its
 * absolute amount and any other tax adds as read. Exported so the review derivation signs its totals
 * with the same rule as the validation.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-074
 */
export function businessPartnerPortalPurchaseInvoiceTaxContribution(
  amount: number | null,
  base: number | null,
  tax: BusinessPartnerPortalPurchaseTax | undefined,
): number {
  if (amount === null) return 0;
  if (!tax) return amount;

  return businessPartnerPortalSignedTaxContribution(
    amount,
    base,
    WITHHOLDING_CATEGORIES.has(tax.category),
  );
}

/**
 * The core of the sign convention of a tax row, for a row whose kind is already known: the base
 * gives the sign and the amount only the magnitude. A tax adds `sign(base) x |amount|` and a
 * withholding `-sign(base) x |amount|`; a missing or zero base gives no sign, so a withholding
 * subtracts its absolute amount and any other tax adds as read. Exported so every sum that signs
 * rows, the validation, the review derivation and the line tax correction, shares one rule.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-074
 */
export function businessPartnerPortalSignedTaxContribution(
  amount: number,
  base: number | null,
  isWithholding: boolean,
): number {
  const sign = base === null ? 0 : Math.sign(round(base));

  if (sign === 0) return isWithholding ? -Math.abs(amount) : amount;

  return (isWithholding ? -sign : sign) * Math.abs(amount);
}

/**
 * The tax rules of a purchase invoice, as a pure function over the rows read and the catalog,
 * with no I/O, so any caller applies the same decisions. Every rule runs, none stops at the first
 * failure.
 *
 * Rule 1, candidates: per tax row (of the positions and of the breakdown) one catalog tax is
 * chosen by percentage, region first (national withholdings always included), then the fiscal
 * position. One candidate matches the row,
 * none leaves it unmatched (`TAX_UNMATCHED`, which sends the invoice to review unless the legal
 * entity sends unmatched taxes), several are `TAX_AMBIGUOUS` (review unless the legal entity sends
 * ambiguous taxes). The two flags are independent: neither covers the other's case. A row without percentage has
 * nothing to look for, so it is unmatched. A row whose read amount has the opposite sign of its base
 * only considers withholdings; any other case considers every candidate. A row that already stores a
 * `taxId` (chosen by a reviewer or by an earlier run) keeps it: it is not searched, raises neither
 * finding and is not rewritten, but rules 2 and 3 still run on it.
 *
 * Rule 2, row amount: independent of the catalog and of the flag, `base x percentage / 100`
 * must equal the amount read within `rowAmountTolerance` (`TAX_AMOUNT_MISMATCH`), both rounded to
 * the scale of the row kind: 4 decimals for a position tax (a line value), cents for a breakdown row. The base of a position tax is the net amount of its line; the base of a
 * breakdown row is its own. Magnitudes are compared: the sign belongs to rule 3. A row without
 * base or amount has nothing to compare and is not evaluated.
 *
 * Rule 3, sums, within `totalAmountTolerance` (`TOTAL_AMOUNT_MISMATCH`): the net amounts of the
 * lines, grouped by ordinary tax with each group rounded once (`businessPartnerPortalGroupedLinesSubtotal`),
 * add up to the subtotal, and subtotal plus the breakdown rows equals the total. The base of
 * a breakdown row gives its sign and the read amount only its magnitude: a matched or stored tax
 * adds `sign(base) x |amount|`, a WITHHOLDING or RENTAL_WITHHOLDING one `-sign(base) x |amount|`,
 * whatever sign was read. A row without catalog tax (unmatched, ambiguous, or a stored tax absent
 * from the catalog) adds its amount as read, so a negative amount subtracts. An invoice without
 * breakdown rows uses the header `taxAmount`, as read, as the tax term. A pass-through expense is
 * just an added row: it sits outside the subtotal.
 *
 * Amounts are rounded to cents before every comparison, except the sum of the lines (rule 3, the
 * line values keep 4 decimals and each tax group is rounded once) and the row amount of a position tax
 * (rule 2, compared at the 4 decimals of a line value).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-011
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-074
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-079
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-085
 */
export function businessPartnerPortalValidatePurchaseInvoiceTaxes(
  input: BusinessPartnerPortalPurchaseInvoiceTaxRulesInput,
): BusinessPartnerPortalPurchaseInvoiceTaxRulesResult {
  const { header, positions, breakdowns, legalEntity } = input;
  const traces: BusinessPartnerPortalPurchaseInvoiceTaxTrace[] = [];
  let requiresReview = false;

  const rows: TaxRow[] = [
    ...positions.flatMap((position) =>
      position.taxes.map((tax) => ({
        rowKind: 'POSITION_TAX' as const,
        rowId: tax.id,
        storedTaxId: tax.taxId,
        percentage: tax.percentage,
        base: position.positionTotal,
        amount: tax.amount,
      })),
    ),
    ...breakdowns.map((row) => ({
      rowKind: 'TAX_BREAKDOWN' as const,
      rowId: row.id,
      storedTaxId: row.taxId,
      percentage: row.percentage,
      base: row.base,
      amount: row.amount,
    })),
  ];

  // Rule 1
  const matchedTax = new Map<string, BusinessPartnerPortalPurchaseTax>();
  const matches = rows.map(({ rowKind, rowId, storedTaxId, percentage, base, amount }) => {
    if (storedTaxId) {
      const storedTax = input.catalog.find((tax) => tax.id === storedTaxId);

      if (storedTax) matchedTax.set(`${rowKind}:${rowId}`, storedTax);

      return { rowKind, rowId, taxId: storedTaxId };
    }

    const candidates = percentage === null ? [] : candidatesOf(percentage, amount, base, input);
    const row = { rowKind, rowId, percentage };

    if (candidates.length === 1) {
      matchedTax.set(`${rowKind}:${rowId}`, candidates[0]);
      return { rowKind, rowId, taxId: candidates[0].id };
    }
    if (candidates.length === 0) {
      traces.push({
        eventType: EventType.TAX_UNMATCHED,
        detail: { ...row, sent: legalEntity.sendWithUnmatchedTaxes },
      });
      requiresReview ||= !legalEntity.sendWithUnmatchedTaxes;
    } else {
      traces.push({
        eventType: EventType.TAX_AMBIGUOUS,
        detail: {
          ...row,
          candidateCodes: candidates.map((tax) => tax.code),
          sent: legalEntity.sendWithAmbiguousTaxes,
        },
      });
      requiresReview ||= !legalEntity.sendWithAmbiguousTaxes;
    }

    return { rowKind, rowId, taxId: null };
  });

  // Rule 2
  for (const { rowKind, rowId, percentage, base, amount } of rows) {
    if (percentage === null || base === null || amount === null) continue;

    // A position tax carries 4 decimals (its net and its tax are line values): comparing it in
    // cents would raise a mismatch from two roundings of one figure.
    const scale = rowKind === 'POSITION_TAX' ? LINE_SCALE : 2;
    const expectedAmount = round((base * round(percentage)) / 100, scale);
    const difference = round(Math.abs(expectedAmount) - Math.abs(round(amount, scale)), scale);

    if (Math.abs(difference) > legalEntity.rowAmountTolerance) {
      traces.push({
        eventType: EventType.TAX_AMOUNT_MISMATCH,
        detail: {
          rowKind,
          rowId,
          percentage,
          base: round(base, scale),
          expectedAmount,
          readAmount: round(amount, scale),
          tolerance: legalEntity.rowAmountTolerance,
        },
      });
      requiresReview = true;
    }
  }

  // Rule 3
  const checkSum = (check: 'LINES_VS_SUBTOTAL' | 'TOTAL', expected: number, read: number) => {
    if (Math.abs(round(expected - read)) <= legalEntity.totalAmountTolerance) return;

    traces.push({
      eventType: EventType.TOTAL_AMOUNT_MISMATCH,
      detail: {
        check,
        expectedAmount: round(expected),
        readAmount: round(read),
        tolerance: legalEntity.totalAmountTolerance,
      },
    });
    requiresReview = true;
  };

  checkSum(
    'LINES_VS_SUBTOTAL',
    businessPartnerPortalGroupedLinesSubtotal(
      positions.map((position) => ({
        positionTotal: position.positionTotal,
        taxes: position.taxes.map((tax) => ({
          taxId: tax.taxId,
          percentage: tax.percentage,
          category: matchedTax.get(`POSITION_TAX:${tax.id}`)?.category ?? null,
        })),
      })),
    ),
    header.subtotal,
  );
  checkSum(
    'TOTAL',
    breakdowns.length === 0
      ? round(header.subtotal) + round(header.taxAmount)
      : breakdowns.reduce(
          (sum, row) =>
            sum +
            round(
              businessPartnerPortalPurchaseInvoiceTaxContribution(
                row.amount,
                row.base,
                matchedTax.get(`TAX_BREAKDOWN:${row.id}`),
              ),
            ),
          round(header.subtotal),
        ),
    header.totalAmount,
  );

  return { matches, traces, requiresReview };
}
