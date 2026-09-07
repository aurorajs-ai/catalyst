import type { BillerBillingInput } from '@app/biller/billing-run/domain';
import { billerAddAmounts } from '@app/biller/billing-run/shared';

import { billerDeviceAccruesFeeInPeriod } from './biller-device-accrues-fee-in-period.function';
import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

const ZERO = '0.00';

/**
 * The twelve-month window the fee covers, starting at the period's own month — `07/2026 – 06/2027`
 * for period `202607`. §4b.4 of the product definition prints it inside the concept text, which is
 * why the annual fee cannot share a line with the pay-per-use one (design D4, point 1).
 */
function coveredWindow(period: string): string {
  const year = Number(period.slice(0, 4));
  const month = Number(period.slice(4, 6));
  const lastMonth = month === 1 ? 12 : month - 1;
  const lastYear = month === 1 ? year : year + 1;
  const from = `${String(month).padStart(2, '0')}/${year}`;
  const to = `${String(lastMonth).padStart(2, '0')}/${lastYear}`;

  return `${from} – ${to}`;
}

/**
 * M-1 / CN-1 — the annual fee.
 *
 * A device whose fee mode is `ANNUAL` is charged the FULL `feeAmount` of its tariff once a year, in
 * the period whose month matches the month of its `deliveredAt`. The anniversary is the delivery
 * date and nothing else (BR-BILLER-001); the amount is the tariff's as it stands, because the
 * tariff already carries any commercial discount (BR-BILLER-006) and a device has exactly one
 * tariff with no assignment history (BR-BILLER-007). It is NEVER prorated on charge — a device
 * deregistered part-way through the period pays it in full (CN-2). The only proration in the engine
 * is the early-termination refund.
 *
 * Only the MONTH is compared, so a 29 February delivery needs no leap-year handling here (design
 * D6, last paragraph). The YEAR is bounded by the subscription window instead, which is what stops
 * a device delivered in a LATER July from being charged in this one.
 *
 * Every qualifying device necessarily shares that anniversary month, hence the same covered window,
 * so one summed line always suffices (design D4, point 1).
 *
 * @rule BR-BILLER-019 — la cuota anual, en el mes del aniversario y solo ahi
 * @rule BR-BILLER-001 — el aniversario es `deliveredAt`
 */
export function billerBuildAnnualFeeConcept(
  input: BillerBillingInput,
): BillerInvoiceConceptDraft | null {
  const periodMonth = input.period.slice(4, 6);

  const chargeable = input.devices.filter(
    (device) =>
      device.feeMode === 'ANNUAL' &&
      device.deliveredAt.slice(5, 7) === periodMonth &&
      billerDeviceAccruesFeeInPeriod(device, input.periodStart, input.periodEnd),
  );

  const netAmount = billerAddAmounts(...chargeable.map((device) => device.tariff.feeAmount));

  if (netAmount === ZERO) {
    return null;
  }

  return {
    concept: `Cuota de Servicio (anual ${coveredWindow(input.period)})`,
    deviceCount: chargeable.length,
    // `quantity` is a `decimal[12,2]` column holding a whole count here; rendering it through the
    // same helper as the amounts keeps one formatting policy instead of a hand-written '.00'.
    quantity: billerAddAmounts(chargeable.length),
    netAmount,
    sourceRef: null,
  };
}
