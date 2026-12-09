import {
  BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE as LINE_SCALE,
  businessPartnerPortalRoundAmount as round,
} from '@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';
import { BadRequestException } from '@nestjs/common';

// Column scales of purchase_invoice_position: quantity numeric(10,4), the amounts numeric(12,4)
// (LINE_SCALE), the discount percent 2 decimals.
const QUANTITY_SCALE = 4;

// A type alias, not an interface: the write plan diffs it as a `Record<string, unknown>`.
/** The six figures a line stores; the stored row has them all as numbers. */
export type BusinessPartnerPortalPurchaseInvoiceLineAmounts = {
  quantity: number;
  unitPrice: number;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  positionTotal: number;
};

export interface BusinessPartnerPortalComputePurchaseInvoiceLineAmountsInput {
  /** What the client sent: the discount is exactly one of the two fields. */
  sent: {
    quantity: number;
    unitPrice: number;
    discountPercent?: number | null;
    discountAmount?: number | null;
  };
  /** The stored row of the line, or none for a new line. */
  stored?: BusinessPartnerPortalPurchaseInvoiceLineAmounts | null;
}

/**
 * True when the rounded sent quantity, unit price and discount field equal the stored ones: the
 * line keeps its stored figures. Only the discount field that was sent is compared.
 */
function isUnchangedStoredLine(
  sent: {
    quantity: number;
    unitPrice: number;
    sentPercent: number | null;
    sentAmount: number | null;
  },
  stored: BusinessPartnerPortalPurchaseInvoiceLineAmounts,
): boolean {
  return (
    round(stored.quantity, QUANTITY_SCALE) === sent.quantity &&
    round(stored.unitPrice, LINE_SCALE) === sent.unitPrice &&
    (sent.sentPercent !== null
      ? round(stored.discountPercent) === sent.sentPercent
      : round(stored.discountAmount, LINE_SCALE) === sent.sentAmount)
  );
}

/**
 * Computes the amounts of a review line on the server; the client never sends the line amount.
 * Every figure is rounded to the scale of its column: 4 decimals for the amounts (calculation
 * data, rounded to cents once in the invoice footer), 2 for the discount percent. A line whose sent quantity, unit price and
 * discount field equal the stored ones keeps its stored figures: a line converted from a
 * tax-included price does not satisfy subtotal = quantity x unit price to the last decimal, and recomputing
 * it would change totals nobody touched. Otherwise: subtotal = quantity x unit price; a percent
 * gives discountAmount = subtotal x percent / 100, an amount gives discountPercent =
 * discountAmount / subtotal x 100 (0 when the subtotal is 0); positionTotal = subtotal - discountAmount.
 * A request that sends both discount fields, or neither, is rejected with a 400.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-084
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-085
 */
export function businessPartnerPortalComputePurchaseInvoiceLineAmounts({
  sent,
  stored,
}: BusinessPartnerPortalComputePurchaseInvoiceLineAmountsInput): BusinessPartnerPortalPurchaseInvoiceLineAmounts {
  const hasPercent = sent.discountPercent != null;
  const hasAmount = sent.discountAmount != null;

  if (hasPercent === hasAmount) {
    // Without `statusCode` in the body the Apollo driver drops it to a 500 and loses `translation`.
    throw new BadRequestException({
      statusCode: 400,
      error: 'Bad Request',
      message:
        'A purchase invoice line must send exactly one of discountPercent and discountAmount',
      translation: 'business-partner-portal.error.purchaseInvoiceLineDiscountExactlyOne',
    });
  }

  const quantity = round(sent.quantity, QUANTITY_SCALE);
  const unitPrice = round(sent.unitPrice, LINE_SCALE);
  const sentPercent = hasPercent ? round(sent.discountPercent as number) : null;
  const sentAmount = hasAmount ? round(sent.discountAmount as number, LINE_SCALE) : null;

  if (stored && isUnchangedStoredLine({ quantity, unitPrice, sentPercent, sentAmount }, stored)) {
    return {
      quantity: stored.quantity,
      unitPrice: stored.unitPrice,
      subtotal: stored.subtotal,
      discountPercent: stored.discountPercent,
      discountAmount: stored.discountAmount,
      positionTotal: stored.positionTotal,
    };
  }

  const subtotal = round(quantity * unitPrice, LINE_SCALE);
  const discountAmount =
    sentAmount ?? round((subtotal * (sentPercent as number)) / 100, LINE_SCALE);
  const discountPercent =
    sentPercent ?? (subtotal === 0 ? 0 : round((discountAmount / subtotal) * 100));

  return {
    quantity,
    unitPrice,
    subtotal,
    discountPercent,
    discountAmount,
    positionTotal: round(subtotal - discountAmount, LINE_SCALE),
  };
}
