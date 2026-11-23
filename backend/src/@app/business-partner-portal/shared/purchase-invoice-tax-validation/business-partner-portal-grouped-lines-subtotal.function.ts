import { businessPartnerPortalRoundAmount as round } from './business-partner-portal-round-amount.function.js';

const NOT_ORDINARY_CATEGORIES: ReadonlySet<string> = new Set(['WITHHOLDING', 'RENTAL_WITHHOLDING']);
const PASS_THROUGH_CATEGORY = 'PASS_THROUGH';

/** A line as the subtotal sees it: its net and its taxes, each with the category the catalog gives it. */
export interface BusinessPartnerPortalSubtotalLine {
  positionTotal: number;
  taxes: {
    taxId: string | null;
    percentage: number | null;
    /** Catalog category of the tax; null when it has no catalog entry (an unmatched read). */
    category: string | null;
  }[];
}

/**
 * The taxable base of the invoice: the sum of its groups, each group rounded to cents once. It is
 * how the invoice prints it (the subtotal is the sum of the rounded per-type bases), so the
 * extraction (subtotal as read) and the review (subtotal derived) agree.
 *
 * A line's group is the set of its ordinary taxes. Withholdings (WITHHOLDING, RENTAL_WITHHOLDING)
 * are not part of the key, so a line with VAT and a withholding counts once, under its VAT. A tax
 * without catalog entry is keyed by its percentage, like a breakdown row. A line with two ordinary
 * taxes (VAT and a surcharge) forms its own group, keyed by both. A line without ordinary tax
 * (none, or only withholdings) joins the group of the lines without tax. A line carrying a
 * pass-through tax is outside the subtotal.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-085
 */
export function businessPartnerPortalGroupedLinesSubtotal(
  lines: readonly BusinessPartnerPortalSubtotalLine[],
): number {
  const groups = new Map<string, number>();

  for (const { positionTotal, taxes } of lines) {
    if (taxes.some(({ category }) => category === PASS_THROUGH_CATEGORY)) continue;

    const key = [
      ...new Set(
        taxes
          .filter(({ category }) => category === null || !NOT_ORDINARY_CATEGORIES.has(category))
          .map(({ taxId, percentage }) => taxId ?? `UNMATCHED:${percentage}`),
      ),
    ]
      .sort()
      .join('+');

    groups.set(key, (groups.get(key) ?? 0) + positionTotal);
  }

  // The groups are already in cents: this round only drops the binary noise of their sum.
  return round([...groups.values()].reduce((sum, group) => sum + round(group), 0));
}
