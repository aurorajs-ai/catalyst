import type {
  BillerBillingDeviceSnapshot,
  BillerBillingInput,
} from '@app/biller/billing-run/domain';
import {
  billerAddAmounts,
  billerAddDaysToDate,
  billerCountDaysInclusive,
  billerCountWholeMonths,
  billerFirstDayOfNextMonth,
  billerMultiplyAmount,
} from '@app/biller/billing-run/shared';

import type { BillerInvoiceConceptDraft } from './biller-invoice-concept.types';

const ZERO = '0.00';
const MONTHS_IN_A_YEAR = 12;

interface BillerDeviceRefund {
  netAmount: string;
  windowStart: string;
  windowEnd: string;
}

/** `2026-03-15` as the `15/03/2026` the printed concept carries. */
function asPrintedDate(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

/**
 * The start of the annual period the device was charged for, aligned to the MONTH because that is
 * how the fee is charged: `billerBuildAnnualFeeConcept` compares only the month of `deliveredAt`
 * against the period, and prints the covered window as whole months (`01/2027 – 12/2027`).
 *
 * Deriving it from the anniversary DATE instead put the two rules a year apart whenever the
 * cancellation fell earlier in the anniversary month than the delivery day: the fee rule opened a
 * fresh year while the refund still believed the previous one was all but consumed, so a device
 * delivered on the 15th and cancelled on the 10th was charged a whole year with nothing returned.
 */
function annualPeriodStart(device: BillerBillingDeviceSnapshot, deregisteredAt: string): string {
  const yearOfDeregistration = Number(deregisteredAt.slice(0, 4));
  const monthStartThisYear = firstDayOfAnniversaryMonth(device.deliveredAt, yearOfDeregistration);

  return monthStartThisYear <= deregisteredAt
    ? monthStartThisYear
    : firstDayOfAnniversaryMonth(device.deliveredAt, yearOfDeregistration - 1);
}

/** `YYYY-MM-01` for the month of `deliveredAt` in `year`. */
function firstDayOfAnniversaryMonth(deliveredAt: string, year: number): string {
  return `${year}-${deliveredAt.slice(5, 7)}-01`;
}

/**
 * One device's refund, or `null` when it has nothing unconsumed left. `MONTHLY` counts whole months
 * with the cancellation month consumed; `DAILY` counts the calendar days strictly after the
 * deregistration, over the days the annual window contains — so a leap window divides by 366.
 *
 * The printed window is the one actually refunded, which is why its opening differs by base:
 * MONTHLY refunds whole months, so it opens on the first day of the month after the cancellation;
 * DAILY refunds days, so it opens the day after it. Both close at the end of the annual period.
 */
function refundOf(
  device: BillerBillingDeviceSnapshot,
  input: BillerBillingInput,
): BillerDeviceRefund | null {
  const deregisteredAt = device.deregisteredAt;

  if (deregisteredAt === null) {
    return null;
  }

  const yearOpen = annualPeriodStart(device, deregisteredAt);
  const nextYearOpen = firstDayOfAnniversaryMonth(
    device.deliveredAt,
    Number(yearOpen.slice(0, 4)) + 1,
  );
  const windowEnd = billerAddDaysToDate(nextYearOpen, -1);

  if (input.parameters.prorationBase === 'DAILY') {
    const windowStart = billerAddDaysToDate(deregisteredAt, 1);
    const unconsumedDays = billerCountDaysInclusive(windowStart, windowEnd);
    const daysInTheYear = billerCountDaysInclusive(yearOpen, windowEnd);

    if (unconsumedDays === 0) {
      return null;
    }

    return {
      netAmount: billerMultiplyAmount(device.tariff.feeAmount, -unconsumedDays, daysInTheYear),
      windowStart,
      windowEnd,
    };
  }

  const consumedMonths = billerCountWholeMonths(yearOpen, deregisteredAt) + 1;
  const unconsumedMonths = MONTHS_IN_A_YEAR - consumedMonths;

  if (unconsumedMonths <= 0) {
    return null;
  }

  return {
    netAmount: billerMultiplyAmount(device.tariff.feeAmount, -unconsumedMonths, MONTHS_IN_A_YEAR),
    windowStart: billerFirstDayOfNextMonth(deregisteredAt),
    windowEnd,
  };
}

/**
 * CN-4 — the early-termination refund, the only proration in the engine.
 *
 * An annual device deregistered inside the period, before completing the year it was charged for,
 * produces a NEGATIVE concept for the unconsumed fraction of its fee. The month of the cancellation
 * is CONSUMED, and so is the anniversary month the count starts from: a fee charged in January and
 * a deregistration in March leaves nine unconsumed months, April to December, not ten. That
 * deliberately deviates from the product definition's older illustrative example, on the product
 * owner's decision (design D6) — do not re-derive the example's arithmetic and report a defect.
 *
 * `parameters.prorationBase` selects the unit, and it is read from the parameters FROZEN on the run
 * (BR-BILLER-012); this rule reads no configuration of its own.
 *
 * The amount comes from the device's CURRENT tariff `feeAmount`, not from the amount invoiced a
 * year ago: the calculator's input carries no invoice history, and BR-BILLER-007 gives a device
 * exactly one tariff with no assignment history, so the two are the same value unless the tariff's
 * own price was edited in between (design assumption 1).
 *
 * Several devices deregistered in the same period aggregate into ONE line (design D4, row 2), whose
 * printed window spans the widest window they refund between them.
 *
 * @rule BR-BILLER-021 — la devolucion por baja anticipada, por meses enteros
 */
export function billerBuildRefundConcept(
  input: BillerBillingInput,
): BillerInvoiceConceptDraft | null {
  const refunds = input.devices
    .filter(
      (device) =>
        device.feeMode === 'ANNUAL' &&
        device.deregisteredAt !== null &&
        device.deregisteredAt >= input.periodStart &&
        device.deregisteredAt <= input.periodEnd,
    )
    .map((device) => refundOf(device, input))
    .filter((refund): refund is BillerDeviceRefund => refund !== null)
    // The zero rule, applied one level down: a device with unconsumed months whose amount still
    // rounds to zero — a free tariff, or a fee small enough that its fraction disappears at scale
    // 2 — returns nothing, so it must not inflate the device count, the quantity or the printed
    // window of a line built from the devices that DO return money.
    .filter((refund) => refund.netAmount !== ZERO);

  const netAmount = billerAddAmounts(...refunds.map((refund) => refund.netAmount));

  if (netAmount === ZERO) {
    return null;
  }

  const windowStarts = refunds.map((refund) => refund.windowStart).sort();
  const windowEnds = refunds.map((refund) => refund.windowEnd).sort();

  return {
    concept: `Devolución cuota (prorrateo ${asPrintedDate(windowStarts[0])} – ${asPrintedDate(windowEnds[windowEnds.length - 1])})`,
    deviceCount: refunds.length,
    quantity: billerAddAmounts(refunds.length),
    netAmount,
    sourceRef: null,
  };
}
