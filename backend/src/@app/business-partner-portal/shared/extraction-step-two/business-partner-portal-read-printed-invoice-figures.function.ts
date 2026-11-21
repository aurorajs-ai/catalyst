import type { BusinessPartnerPortalPrintedTaxRow } from './business-partner-portal-extraction-doubt.types.js';

/** A line as the document prints it, before any conversion to net. */
export interface BusinessPartnerPortalPrintedInvoiceLine {
  quantity: number | null;
  /** Price before the discount of the line. */
  unitPrice: number | null;
  /** Discount printed on the line; 0 when none, and for a stored `step-one-v11` answer. */
  discountAmount: number;
  discountPercent: number;
  amount: number | null;
  taxRate: number | null;
}

/** The figures step 1 read from the document, kept raw in `supplier-document.ocrData`. */
export interface BusinessPartnerPortalPrintedInvoiceFigures {
  lines: BusinessPartnerPortalPrintedInvoiceLine[];
  subtotal: number | null;
  total: number | null;
  taxes: BusinessPartnerPortalPrintedTaxRow[];
}

const TAX_KINDS: readonly string[] = ['TAX', 'WITHHOLDING', 'EQUIVALENCE_SURCHARGE'];

/**
 * The most printed lines a step 1 answer may expand to, shared by the step 1 mapper and this
 * reader. The document comes from an external supplier, so a crafted one could ask for any
 * printedCount; the measured maximum over 815 real invoices is 171 expanded lines.
 */
export const BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES = 2000;

/**
 * Narrows the raw step 1 answer stored in `supplier-document.ocrData` (jsonb, so untrusted) to the
 * figures the line tax correction needs. The positions of the invoice store the amounts already
 * converted to net, so only this answer still holds what the document prints. Returns null when
 * the shape is not the expected one: no printed figures to rely on. Nothing is cast (HR-ACL-001).
 * Since `step-one-v10` the stored answer groups identical lines with a `printedCount`: each entry is
 * expanded here into that many printed lines, so there is one per position, as in the step 1
 * mapper (BR-BPP-SUPPLIER-DOCUMENT-036). Absent, null or lower than 1 counts as 1. Since
 * `step-one-v12` each line also carries the discount printed on it; an answer stored before that
 * has no such fields, so absent or null counts as 0 and is no reason to return null
 * (BR-BPP-SUPPLIER-DOCUMENT-039).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-SUPPLIER-DOCUMENT-036
 * @rule BR-BPP-SUPPLIER-DOCUMENT-037
 * @rule BR-BPP-SUPPLIER-DOCUMENT-039
 */
export function businessPartnerPortalReadPrintedInvoiceFigures(
  ocrData: unknown,
): BusinessPartnerPortalPrintedInvoiceFigures | null {
  if (
    !isRecord(ocrData) ||
    !isRecord(ocrData.header) ||
    !Array.isArray(ocrData.lines) ||
    !Array.isArray(ocrData.taxes)
  ) {
    return null;
  }

  const groups: { count: number; line: BusinessPartnerPortalPrintedInvoiceLine }[] = [];
  for (const entry of ocrData.lines) {
    if (
      !isRecord(entry) ||
      !isNullableNumber(entry.amount) ||
      !isNullableNumber(entry.taxRate) ||
      !isNullableNumber(entry.quantity) ||
      !isNullableNumber(entry.unitPrice) ||
      !isNullableNumber(entry.discountAmount) ||
      !isNullableNumber(entry.discountPercent) ||
      !isNullableNumber(entry.printedCount) ||
      (typeof entry.printedCount === 'number' && !Number.isInteger(entry.printedCount))
    ) {
      return null;
    }
    groups.push({
      count: Math.max(entry.printedCount ?? 1, 1),
      line: {
        quantity: entry.quantity ?? null,
        unitPrice: entry.unitPrice ?? null,
        discountAmount: entry.discountAmount ?? 0,
        discountPercent: entry.discountPercent ?? 0,
        amount: entry.amount ?? null,
        taxRate: entry.taxRate ?? null,
      },
    });
  }

  // ocrData is the raw model answer (untrusted jsonb), so the total is checked before expanding.
  if (
    groups.reduce((sum, { count }) => sum + count, 0) > BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES
  ) {
    return null;
  }

  const lines = groups.flatMap(({ count, line }) =>
    Array.from({ length: count }, () => ({ ...line })),
  );

  const taxes: BusinessPartnerPortalPrintedTaxRow[] = [];
  for (const entry of ocrData.taxes) {
    if (
      !isRecord(entry) ||
      typeof entry.kind !== 'string' ||
      !TAX_KINDS.includes(entry.kind) ||
      !isNullableNumber(entry.rate) ||
      !isNullableNumber(entry.taxableAmount) ||
      !isNullableNumber(entry.taxAmount)
    ) {
      return null;
    }
    taxes.push({
      kind: entry.kind,
      rate: entry.rate ?? null,
      taxableAmount: entry.taxableAmount ?? null,
      taxAmount: entry.taxAmount ?? null,
    });
  }

  const { subtotal, total } = ocrData.header;

  return {
    lines,
    subtotal: typeof subtotal === 'number' ? subtotal : null,
    total: typeof total === 'number' ? total : null,
    taxes,
  };
}

const isNullableNumber = (value: unknown): value is number | null | undefined =>
  value === null || value === undefined || typeof value === 'number';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
