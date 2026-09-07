import type { BillerBillingInput } from '@app/biller/billing-run/domain';
import { billerAddAmounts } from '@app/biller/billing-run/shared';

import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

const ZERO = '0.00';

/**
 * CN-10 — the highway tolls of the period.
 *
 * Every transit on the `HIGHWAY` business line is billed at the `netAmount` the motorway operator
 * delivered, of either event type. The rule deliberately does NOT consult `input.devices`:
 * deregistering a device stops its FEE, not its consumption, so a transit is billed whether or not
 * its device was registered on the transit date or on the run date (implements BR-BILLER-003). A
 * transit whose device is no longer among the customer's devices at all is billed just the same.
 *
 * No amount is recomputed, rounded or re-signed here. A motorway credit arrives already carrying a
 * negative amount and is aggregated as it stands, so it lowers the total with no sign handling of
 * its own.
 *
 * `deviceCount` counts the DISTINCT devices that used a highway, while `quantity` counts the
 * transits aggregated — §4b.2's two different columns. The transits' own `taxRate` is not read: the
 * summary shows their net sum and the invoice's single rate (design D5).
 *
 * @rule BR-BILLER-022 — los transitos se facturan siempre
 * @rule BR-BILLER-003 — sus importes llegan ya valorados
 */
export function billerBuildHighwayTollConcept(
  input: BillerBillingInput,
): BillerInvoiceConceptDraft | null {
  const tolls = input.transits.filter((transit) => transit.businessLine === 'HIGHWAY');
  const netAmount = billerAddAmounts(...tolls.map((transit) => transit.netAmount));

  if (netAmount === ZERO) {
    return null;
  }

  return {
    concept: 'Peajes Autopistas',
    deviceCount: new Set(tolls.map((transit) => transit.deviceId)).size,
    quantity: billerAddAmounts(tolls.length),
    netAmount,
    sourceRef: null,
  };
}
