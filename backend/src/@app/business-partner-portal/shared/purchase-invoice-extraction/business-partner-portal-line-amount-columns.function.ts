import { businessPartnerPortalRoundAmount } from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';

export interface BusinessPartnerPortalLineAmountColumnsInput {
  /** The line as the document prints it. */
  line: { quantity: number | null; unitPrice: number | null; amount: number | null };
  /** The amount the conversion to net left for the line; null when the line has no amount. */
  amount: number | null;
  /** True when the conversion changed the printed amount to a net one. */
  isConverted: boolean;
}

export interface BusinessPartnerPortalLineAmountColumns {
  quantity: number;
  unitPrice: number;
  subtotal: number;
  positionTotal: number;
}

/**
 * The amount columns of a stored position. A converted line stores its net amount in all three
 * columns (the printed unit price and subtotal include the tax), so quantity x unitPrice can differ
 * from subtotal by up to half a cent per unit; a line left as read keeps the printed values:
 * quantity x unitPrice, or the printed amount when either is missing. Used when the invoice is
 * created and when the doubt review corrects the tax of a line and the conversion is repeated.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-033
 */
export function businessPartnerPortalLineAmountColumns({
  line,
  amount,
  isConverted,
}: BusinessPartnerPortalLineAmountColumnsInput): BusinessPartnerPortalLineAmountColumns {
  const hasQuantityAndUnitPrice = line.quantity !== null && line.unitPrice !== null;
  const quantity = line.quantity ?? 1;
  const positionTotal = amount ?? 0;

  return {
    quantity,
    unitPrice: isConverted
      ? businessPartnerPortalRoundAmount(positionTotal / quantity)
      : (line.unitPrice ?? 0),
    subtotal: isConverted
      ? positionTotal
      : hasQuantityAndUnitPrice
        ? businessPartnerPortalRoundAmount(line.quantity! * line.unitPrice!)
        : (line.amount ?? 0),
    positionTotal,
  };
}
