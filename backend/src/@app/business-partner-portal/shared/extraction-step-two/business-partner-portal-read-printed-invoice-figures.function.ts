import type { BusinessPartnerPortalPrintedTaxRow } from './business-partner-portal-extraction-doubt.types.js';

/** A line as the document prints it, before any conversion to net. */
export interface BusinessPartnerPortalPrintedInvoiceLine {
  quantity: number | null;
  unitPrice: number | null;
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
 * Narrows the raw step 1 answer stored in `supplier-document.ocrData` (jsonb, so untrusted) to the
 * figures the line tax correction needs. The positions of the invoice store the amounts already
 * converted to net, so only this answer still holds what the document prints. Returns null when
 * the shape is not the expected one: no printed figures to rely on. Nothing is cast (HR-ACL-001).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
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

  const lines: BusinessPartnerPortalPrintedInvoiceLine[] = [];
  for (const entry of ocrData.lines) {
    if (
      !isRecord(entry) ||
      !isNullableNumber(entry.amount) ||
      !isNullableNumber(entry.taxRate) ||
      !isNullableNumber(entry.quantity) ||
      !isNullableNumber(entry.unitPrice)
    ) {
      return null;
    }
    lines.push({
      quantity: entry.quantity ?? null,
      unitPrice: entry.unitPrice ?? null,
      amount: entry.amount ?? null,
      taxRate: entry.taxRate ?? null,
    });
  }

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
