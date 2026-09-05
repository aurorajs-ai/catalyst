/**
 * Runtime billing parameters (design D12): read once from `TOOLS_KEY_VALUE_CONFIG` at launch
 * time and frozen onto `billing-run.parameters`. Kept in its own file, sibling to the field
 * schema, rather than folded into `biller-billing-calculation.types.ts` (the calculator seam's
 * contract, design D4) — that file's shape depends on the twelve calculation rules and is not
 * built by this phase; the calculator's `BillerBillingParameters` member imports this type
 * instead of redefining it.
 */
export type BillerBillingVatRounding = 'TOTAL' | 'LINE';

export type BillerBillingProrationBase = 'MONTHLY' | 'DAILY';

export interface BillerBillingParameters {
  /** VAT rate applied to the invoice base, e.g. 0.21. */
  vatRate: number;
  /** TOTAL: rounding is applied once to the invoice total. LINE: applied per line. */
  vatRounding: BillerBillingVatRounding;
  /** Days added to the issue date to compute the due date. */
  dueDays: number;
  /** Composition pattern for the assigned invoice number. */
  invoiceNumberFormat: string;
  /** MONTHLY: proration counts whole months. DAILY: proration counts calendar days. */
  prorationBase: BillerBillingProrationBase;
}
