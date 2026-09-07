import type {
  BillerBillingChargeSnapshot,
  BillerBillingInput,
} from '@app/biller/billing-run/domain';
import { billerAddAmounts } from '@app/biller/billing-run/shared';

import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

const ZERO = '0.00';

/** `biller_invoice_line.concept` is `varchar(255)`; the derived text must fit it. */
const INVOICE_LINE_CONCEPT_MAX_LENGTH = 255;

/** By charge date, then by id — the tie-break that makes the line set byte-stable (design D4). */
function byChargeDateThenId(
  left: BillerBillingChargeSnapshot,
  right: BillerBillingChargeSnapshot,
): number {
  if (left.chargedAt !== right.chargedAt) {
    return left.chargedAt < right.chargedAt ? -1 : 1;
  }

  return left.id < right.id ? -1 : 1;
}

/**
 * CN-6 — the one-off charges of the period, one line each.
 *
 * A charge is issued by the CRM face and priced there. This rule INCORPORATES it: the concept is
 * `Cargos adicionales – <concepto>`, the amount is the charge's exactly, and the calculation never
 * derives, adjusts or splits it. `sourceRef` carries the charge's id, so a line traces back to the
 * row it came from.
 *
 * A charge reports `deviceCount: 0` even when it names a device (design D4, point 4): §4b.4 prints
 * a dash there, because a charge is not attributed to a set of devices — it may be issued against a
 * customer with no device at all.
 *
 * The input array is copied before sorting: the customer worker builds `input` once and still reads
 * it after this call.
 *
 * @rule BR-BILLER-023 — los seis conceptos y la regla del cero
 */
export function billerBuildChargeConcepts(input: BillerBillingInput): BillerInvoiceConceptDraft[] {
  return [...input.charges]
    .sort(byChargeDateThenId)
    .filter((charge) => billerAddAmounts(charge.amount) !== ZERO)
    .map((charge) => ({
      // Bounded at the target column: `biller_charge.concept` allows 255 characters and
      // `biller_invoice_line.concept` is varchar(255), so the prefix overflows anything past 234.
      // That insert would fail inside the customer's transaction, rolling back its whole invoice,
      // and the retry would fail identically until the job dead-lettered — a customer never
      // invoiced, with no recovery inside the engine. Truncating the tail of a display string is
      // the lesser harm, and the untruncated text is still on the charge it came from. The
      // composer calls the invoice-line SERVICE rather than its handler, so `@ApplySchema` never
      // runs on this path and cannot catch it either.
      concept: `Cargos adicionales – ${charge.concept}`.slice(0, INVOICE_LINE_CONCEPT_MAX_LENGTH),
      deviceCount: 0,
      quantity: billerAddAmounts(1),
      // Normalised like its six sibling concepts, not carried verbatim. Adding a single value is
      // identity at the column scale, so BR-BILLER-003's "the amount is carried, never revalued"
      // still holds; what it buys is the guarantee the composer relies on — every amount the
      // calculator returns is already exact at two decimals, so the generated payload's `number`
      // boundary cannot truncate one silently.
      netAmount: billerAddAmounts(charge.amount),
      sourceRef: charge.id,
    }));
}
