import type { BillerBillingInput } from '@app/biller/billing-run/domain';
import { billerAddAmounts } from '@app/biller/billing-run/shared';

import { billerDeviceAccruesFeeInPeriod } from './biller-device-accrues-fee-in-period.function';
import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

const ZERO = '0.00';

/**
 * M-2 — the pay-per-use fee.
 *
 * A device whose fee mode is `PAY_PER_USE` is charged the `feeAmount` of its tariff as a MONTHLY
 * fee, in every period in which THAT device recorded at least one transit that is both on the
 * `HIGHWAY` business line and of event type `CHARGE`, and nothing in a period in which it recorded
 * none. The fee is flat: three transits and one transit cost the same, because a transit triggers
 * the fee rather than being priced by it.
 *
 * The trigger needs BOTH conditions (design assumption 3). The product definition's §4.1 states
 * them together — "solo tránsitos de autopista (`id_linea_negocio = 1`, `tipo_evento = 1`)" — and a
 * month whose only highway movement is a rebate is not a month of use. A `CREDIT` transit is still
 * billed, inside `Peajes Autopistas`; it simply does not, on its own, make the month chargeable.
 * One-off services never trigger it either, however many the customer consumed: they are billed on
 * their own account as consumption.
 *
 * The device's `payPerUseFrom` / `payPerUseTo` window is not read, because the worker does not
 * project it into the snapshot (design assumption 4): the fee mode plus the highway transit decides
 * this rule, and the subscription window of CN-2 bounds it.
 *
 * The concept carries NO covered-window suffix — it covers the month being billed — which is why it
 * cannot share a line with the annual fee (design D4, point 1).
 *
 * @rule BR-BILLER-020 — la cuota mensual, solo en un mes con transito de autopista
 */
export function billerBuildPayPerUseFeeConcept(
  input: BillerBillingInput,
): BillerInvoiceConceptDraft | null {
  const devicesThatUsedAHighway = new Set(
    input.transits
      .filter((transit) => transit.businessLine === 'HIGHWAY' && transit.eventType === 'CHARGE')
      .map((transit) => transit.deviceId),
  );

  const chargeable = input.devices.filter(
    (device) =>
      device.feeMode === 'PAY_PER_USE' &&
      devicesThatUsedAHighway.has(device.id) &&
      billerDeviceAccruesFeeInPeriod(device, input.periodStart, input.periodEnd),
  );

  const netAmount = billerAddAmounts(...chargeable.map((device) => device.tariff.feeAmount));

  if (netAmount === ZERO) {
    return null;
  }

  return {
    concept: 'Cuota de Servicio',
    deviceCount: chargeable.length,
    quantity: billerAddAmounts(chargeable.length),
    netAmount,
    sourceRef: null,
  };
}
