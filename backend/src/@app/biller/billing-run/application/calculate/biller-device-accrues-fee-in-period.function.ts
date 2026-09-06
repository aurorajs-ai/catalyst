import type { BillerBillingDeviceSnapshot } from '@app/biller/billing-run/domain';

/**
 * CN-2 — registration and deregistration bound the fee obligation.
 *
 * A device accrues a fee in a period only while its subscription window overlaps that period: the
 * window opens on `deliveredAt` and closes on `deregisteredAt`, both ends included. Both fee modes
 * go through this predicate, and neither prorates on charge — a device deregistered part-way
 * through a period pays that period in FULL. The only proration in the engine is the
 * early-termination refund (CN-4).
 *
 * The customer's own status and `deregisteredAt` are deliberately not read: the obligation is a
 * property of the device (design assumption 5).
 *
 * Dates are compared as `YYYY-MM-DD` strings, whose lexicographic order IS their chronological
 * order — no `Date` is constructed anywhere in the calculator (design D2).
 */
export function billerDeviceAccruesFeeInPeriod(
  device: BillerBillingDeviceSnapshot,
  periodStart: string,
  periodEnd: string,
): boolean {
  const obligationHasOpened = device.deliveredAt <= periodEnd;
  const obligationStillOpen =
    device.deregisteredAt === null || device.deregisteredAt >= periodStart;

  return obligationHasOpened && obligationStillOpen;
}
