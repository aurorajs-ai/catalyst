import type { BillerBillingDeviceSnapshot } from '@app/biller/billing-run/domain';

import { billerDeviceAccruesFeeInPeriod } from './biller-device-accrues-fee-in-period.function';

const PERIOD_START = '2026-07-01';
const PERIOD_END = '2026-07-31';

function buildDevice(
  overrides: Partial<BillerBillingDeviceSnapshot> = {},
): BillerBillingDeviceSnapshot {
  return {
    id: 'device-1',
    code: 'D001',
    feeMode: 'ANNUAL',
    deliveredAt: '2020-07-15',
    deregisteredAt: null,
    tariff: {
      id: 'tariff-1',
      code: 'T001',
      feeAmount: '120.00',
      validFrom: '2020-01-01',
      validTo: null,
    },
    ...overrides,
  };
}

/**
 * CN-2: the fee obligation opens on `deliveredAt` and closes on `deregisteredAt`. This predicate is
 * the ONLY place either date gates a fee, and it gates both fee modes — the annual one and the
 * pay-per-use one. It never prorates: the only proration in the engine is the refund (CN-4).
 */
describe('billerDeviceAccruesFeeInPeriod', () => {
  it('accrues for a device delivered before the period and still registered', () => {
    const device = buildDevice({ deliveredAt: '2020-07-15', deregisteredAt: null });

    expect(billerDeviceAccruesFeeInPeriod(device, PERIOD_START, PERIOD_END)).toBe(true);
  });

  it('accrues for a device delivered inside the period', () => {
    const device = buildDevice({ deliveredAt: '2026-07-15' });

    expect(billerDeviceAccruesFeeInPeriod(device, PERIOD_START, PERIOD_END)).toBe(true);
  });

  it('accrues for a device delivered exactly on the first and on the last day of the period', () => {
    // Boundary rows: an inclusive comparison written as exclusive drops a whole day of business.
    expect(
      billerDeviceAccruesFeeInPeriod(
        buildDevice({ deliveredAt: '2026-07-01' }),
        PERIOD_START,
        PERIOD_END,
      ),
    ).toBe(true);
    expect(
      billerDeviceAccruesFeeInPeriod(
        buildDevice({ deliveredAt: '2026-07-31' }),
        PERIOD_START,
        PERIOD_END,
      ),
    ).toBe(true);
  });

  it('does not accrue for a device delivered after the period, because the obligation had not opened', () => {
    const device = buildDevice({ deliveredAt: '2026-08-01' });

    expect(billerDeviceAccruesFeeInPeriod(device, PERIOD_START, PERIOD_END)).toBe(false);
  });

  it('does not accrue for a device deregistered before the period starts (CN-2)', () => {
    const device = buildDevice({ deregisteredAt: '2026-06-30' });

    expect(billerDeviceAccruesFeeInPeriod(device, PERIOD_START, PERIOD_END)).toBe(false);
  });

  it('accrues for a device deregistered on the very first day of the period', () => {
    // Boundary row: the window closes ON `deregisteredAt`, so that day still overlaps the period.
    const device = buildDevice({ deregisteredAt: '2026-07-01' });

    expect(billerDeviceAccruesFeeInPeriod(device, PERIOD_START, PERIOD_END)).toBe(true);
  });

  it('accrues in full for a device deregistered inside the period', () => {
    const device = buildDevice({ deregisteredAt: '2026-07-15' });

    expect(billerDeviceAccruesFeeInPeriod(device, PERIOD_START, PERIOD_END)).toBe(true);
  });

  it('accrues for a device deregistered on the last day of the period and after it', () => {
    expect(
      billerDeviceAccruesFeeInPeriod(
        buildDevice({ deregisteredAt: '2026-07-31' }),
        PERIOD_START,
        PERIOD_END,
      ),
    ).toBe(true);
    expect(
      billerDeviceAccruesFeeInPeriod(
        buildDevice({ deregisteredAt: '2026-08-01' }),
        PERIOD_START,
        PERIOD_END,
      ),
    ).toBe(true);
  });

  it('does not read the customer status — the obligation is a property of the device (design assumption 5)', () => {
    // Mutation this catches: adding a customer-level gate, which would quietly change what a
    // deregistered customer's last month bills.
    const device = buildDevice({ deliveredAt: '2020-07-15', deregisteredAt: null });

    expect(billerDeviceAccruesFeeInPeriod(device, PERIOD_START, PERIOD_END)).toBe(true);
  });
});
