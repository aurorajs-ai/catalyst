import {
  BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE as LINE_SCALE,
  businessPartnerPortalRoundAmount,
} from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';

export interface BusinessPartnerPortalLineAmountColumnsInput {
  /**
   * The line as the document prints it. The discount fields are optional because a stored
   * `step-one-v11` answer has none: absent counts as 0.
   */
  line: {
    quantity: number | null;
    unitPrice: number | null;
    discountAmount?: number;
    discountPercent?: number;
    amount: number | null;
  };
  /** The amount the conversion to net left for the line; null when the line has no amount. */
  amount: number | null;
  /** True when the conversion changed the printed amount to a net one. */
  isConverted: boolean;
}

export interface BusinessPartnerPortalLineAmountColumns {
  quantity: number;
  unitPrice: number;
  subtotal: number;
  discountAmount: number;
  discountPercent: number;
  positionTotal: number;
}

/**
 * The amount columns of a stored position: `unitPrice` and `subtotal` are gross (before the
 * discount printed on the line, without tax), `discountAmount` is that discount and
 * `positionTotal` the net amount.
 *
 * A line left as read keeps the printed values: quantity x unitPrice, or the printed amount plus
 * its discount when either is missing; a missing unit price is that gross divided by the quantity
 * (1 when missing), at 4 decimals. A converted line (printed with the tax included) stores the
 * net in `positionTotal` and scales its printed gross with the same factor the conversion applied
 * to the amount (converted net / printed amount), so subtotal - discountAmount = positionTotal and
 * quantity x unitPrice can differ from subtotal by up to half of the last decimal per unit. All
 * the line values keep 4 decimals (`discountPercent` keeps 2): they are calculation data and the
 * rounding to cents happens once, in the invoice totals. Without a discount
 * a converted line stores its net in all three columns. A converted line whose printed amount is 0
 * has no factor: it stores the net and no discount. Used when the invoice is created and when the
 * doubt review corrects the tax of a line and the conversion is repeated.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-033
 * @rule BR-BPP-SUPPLIER-DOCUMENT-041
 * @rule BR-BPP-SUPPLIER-DOCUMENT-043
 */
export function businessPartnerPortalLineAmountColumns({
  line,
  amount,
  isConverted,
}: BusinessPartnerPortalLineAmountColumnsInput): BusinessPartnerPortalLineAmountColumns {
  const quantity = line.quantity ?? 1;
  const positionTotal = amount ?? 0;
  // Rounded to the scale of their columns: the decimal handler rejects more digits, and the model
  // may compute the amount from a percentage.
  const printedDiscount = businessPartnerPortalRoundAmount(line.discountAmount ?? 0, LINE_SCALE);
  const discountPercent = businessPartnerPortalRoundAmount(line.discountPercent ?? 0);
  const printedGross = printedGrossOf(line, printedDiscount);

  if (!isConverted) {
    return {
      quantity,
      // A missing printed price is derived from the gross instead of a placeholder 0: the review
      // edits the price and recomputes the line from it.
      unitPrice:
        line.unitPrice ?? businessPartnerPortalRoundAmount(printedGross / quantity, LINE_SCALE),
      subtotal: printedGross,
      discountAmount: printedDiscount,
      discountPercent,
      positionTotal,
    };
  }

  return convertedColumns({
    quantity,
    positionTotal,
    printedAmount: line.amount ?? 0,
    printedDiscount,
    printedGross,
    discountPercent,
  });
}

// A converted line scales its printed gross with the factor the conversion applied to its amount.
function convertedColumns(input: {
  quantity: number;
  positionTotal: number;
  printedAmount: number;
  printedDiscount: number;
  printedGross: number;
  discountPercent: number;
}): BusinessPartnerPortalLineAmountColumns {
  const { quantity, positionTotal, printedAmount, printedDiscount, printedGross } = input;
  const hasDiscount = printedDiscount !== 0 && printedAmount !== 0;
  const subtotal = hasDiscount
    ? businessPartnerPortalRoundAmount(printedGross * (positionTotal / printedAmount), LINE_SCALE)
    : positionTotal;

  return {
    quantity,
    unitPrice: businessPartnerPortalRoundAmount(subtotal / quantity, LINE_SCALE),
    subtotal,
    discountAmount: hasDiscount
      ? businessPartnerPortalRoundAmount(subtotal - positionTotal, LINE_SCALE)
      : 0,
    discountPercent: hasDiscount ? input.discountPercent : 0,
    positionTotal,
  };
}

// What the printed line costs before its own discount.
function printedGrossOf(
  line: BusinessPartnerPortalLineAmountColumnsInput['line'],
  printedDiscount: number,
): number {
  if (line.quantity !== null && line.unitPrice !== null) {
    return businessPartnerPortalRoundAmount(line.quantity * line.unitPrice, LINE_SCALE);
  }

  return line.amount === null
    ? 0
    : businessPartnerPortalRoundAmount(line.amount + printedDiscount, LINE_SCALE);
}
