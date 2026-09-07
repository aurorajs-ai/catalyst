import type { BillerInvoiceLineDraft } from '@app/biller/billing-run/domain';

/**
 * What a single calculation rule produces: the NET side of one invoice line.
 *
 * The tax side is deliberately absent. Design D5 gives every line the invoice's own `taxRate` and a
 * `grossAmount` derived from it — including the toll line, whose transits arrive carrying the
 * motorway operator's rate instead. Computing that in each of the seven rules would spread one
 * rounding decision across seven files; `billerComposeInvoiceTotals` applies it once, at the single
 * named step design D2 requires, and only then is a `BillerInvoiceLineDraft` complete.
 *
 * This type stays private to `application/calculate/`: `calculate/index.ts` keeps exporting only
 * `BillerCalculateInvoiceService` (HR-BARRELS-003), so no consumer outside the seam ever sees a
 * half-built line. It is derived from `BillerInvoiceLineDraft` rather than declared beside it, so a
 * field added to the contract cannot be forgotten here.
 *
 * Every rule that produces one takes the whole `BillerBillingInput` — the frozen, read-only
 * argument of the seam — so `main()` composes seven calls of one identical shape and no rule can
 * read anything the calculator was not given.
 */
export type BillerInvoiceConceptDraft = Omit<BillerInvoiceLineDraft, 'taxRate' | 'grossAmount'>;
