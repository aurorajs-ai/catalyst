import type { BillerBillingChargeSnapshot, BillerBillingInput } from '@app/biller/billing-run/domain';
import { billerAddAmounts } from '@app/biller/billing-run/shared';

import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

const ZERO = '0.00';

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
 */
export function billerBuildChargeConcepts(input: BillerBillingInput): BillerInvoiceConceptDraft[] {
  return [...input.charges]
    .sort(byChargeDateThenId)
    .filter((charge) => billerAddAmounts(charge.amount) !== ZERO)
    .map((charge) => ({
      concept: `Cargos adicionales – ${charge.concept}`,
      deviceCount: 0,
      quantity: billerAddAmounts(1),
      netAmount: charge.amount,
      sourceRef: charge.id,
    }));
}
