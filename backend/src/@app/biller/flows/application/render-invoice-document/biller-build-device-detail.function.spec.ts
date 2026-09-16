import { BillerDevice, BillerService, BillerTransit } from '@api/graphql';

import {
  billerBuildTransitTable,
  billerComposeInvoiceDetail,
  billerDeviceDisplayId,
} from './biller-build-device-detail.function';

// `occurredAt` is `timestamp(mode:'string', withTimezone:true)`; Postgres returns it as
// `YYYY-MM-DD HH:mm:ss+00` (a space, a timezone offset), never as ISO with a `T` — these fixtures
// use that shape so a regression to a `T`-only parser fails here, not only against a live database.
function buildDevice(overrides: Record<string, unknown>): BillerDevice {
  return {
    id: `device-${Math.random()}`,
    customerId: 'customer-1',
    code: 'A1',
    tariffId: 'tariff-1',
    feeMode: 'ANNUAL',
    status: 'ACTIVE',
    deliveredAt: '2025-01-01',
    ...overrides,
  } as BillerDevice;
}

function buildTransit(overrides: Record<string, unknown>): BillerTransit {
  return {
    id: `transit-${Math.random()}`,
    externalId: 'ext-1',
    deviceId: 'device-1',
    customerId: 'customer-1',
    eventType: 'CHARGE',
    businessLine: 'HIGHWAY',
    occurredAt: '2025-07-10 15:05:00+00',
    baseAmount: '0.70',
    discountAmount: '0.00',
    taxRate: '0.21',
    netAmount: '0.70',
    grossAmount: '0.85',
    ...overrides,
  } as BillerTransit;
}

function buildService(overrides: Record<string, unknown>): BillerService {
  return {
    id: `service-${Math.random()}`,
    requestId: 'req-1',
    customerId: 'customer-1',
    serviceType: 'ORA',
    occurredAt: '2025-07-10 09:00:00+00',
    amount: '1.50',
    ...overrides,
  } as BillerService;
}

describe('billerDeviceDisplayId (design D7)', () => {
  it('prints the serialNumber (PAN) when present', () => {
    expect(
      billerDeviceDisplayId(buildDevice({ serialNumber: '6374960040230633', code: 'A1' })),
    ).toBe('6374960040230633');
  });

  it('falls back to the CRM code when serialNumber is absent', () => {
    expect(billerDeviceDisplayId(buildDevice({ serialNumber: null, code: 'A1' }))).toBe('A1');
  });
});

describe('billerBuildTransitTable', () => {
  it('orders rows by date and time, and totals the amount and discount columns', () => {
    const later = buildTransit({
      occurredAt: '2025-07-24 13:17:00+00',
      netAmount: '1.78',
      discountAmount: '0.00',
    });
    const earlier = buildTransit({
      occurredAt: '2025-07-10 15:05:00+00',
      netAmount: '0.70',
      discountAmount: '0.00',
    });

    const table = billerBuildTransitTable([later, earlier]);

    expect(table.rows.map((r) => r.date + ' ' + r.time)).toEqual([
      '10/07/2025 15:05:00',
      '24/07/2025 13:17:00',
    ]);
    expect(table.totalAmount).toBe('2,48 €');
    expect(table.totalDiscount).toBe('0,00 €');
  });

  it('prints a negative (credit/bonus) transit as a row and reflects it in the total', () => {
    const table = billerBuildTransitTable([
      buildTransit({ netAmount: '5.00' }),
      buildTransit({ netAmount: '-2.00', eventType: 'CREDIT' }),
    ]);

    expect(table.rows.map((r) => r.amount)).toEqual(expect.arrayContaining(['-2,00 €']));
    expect(table.totalAmount).toBe('3,00 €');
  });
});

describe('billerComposeInvoiceDetail', () => {
  it('orders the device list and the device sections by PAN, regardless of query order (PRD 4b.4)', () => {
    const panC = buildDevice({ id: 'd-c', serialNumber: 'PAN-C' });
    const panA = buildDevice({ id: 'd-a', serialNumber: 'PAN-A' });
    const panB = buildDevice({ id: 'd-b', serialNumber: 'PAN-B' });
    const transits = [
      buildTransit({ deviceId: 'd-c' }),
      buildTransit({ deviceId: 'd-a' }),
      buildTransit({ deviceId: 'd-b' }),
    ];

    // Devices arrive in an arbitrary (query) order — C, A, B.
    const detail = billerComposeInvoiceDetail([panC, panA, panB], transits, []);

    expect(detail.deviceIds).toEqual(['PAN-A', 'PAN-B', 'PAN-C']);
    expect(detail.deviceSections.map((s) => s.deviceId)).toEqual(['PAN-A', 'PAN-B', 'PAN-C']);
  });

  it('emits one section per device with activity, and no section for an inactive device', () => {
    const active1 = buildDevice({ id: 'd1', serialNumber: 'PAN-1' });
    const active2 = buildDevice({ id: 'd2', serialNumber: 'PAN-2' });
    const idle = buildDevice({ id: 'd3', serialNumber: 'PAN-3' });
    const transits = [buildTransit({ deviceId: 'd1' }), buildTransit({ deviceId: 'd2' })];

    const detail = billerComposeInvoiceDetail([active1, active2, idle], transits, []);

    expect(detail.hasDeviceList).toBe(true);
    expect(detail.deviceIds).toEqual(['PAN-1', 'PAN-2', 'PAN-3']);
    expect(detail.deviceSections.map((s) => s.deviceId)).toEqual(['PAN-1', 'PAN-2']);
  });

  it("shows a deregistered device's in-period transits in its own section", () => {
    const deregistered = buildDevice({
      id: 'd1',
      serialNumber: 'PAN-1',
      status: 'INACTIVE',
      deregisteredAt: '2025-06-01',
    });
    const transits = [buildTransit({ deviceId: 'd1' })];

    const detail = billerComposeInvoiceDetail([deregistered], transits, []);

    expect(detail.deviceSections).toHaveLength(1);
    expect(detail.deviceSections[0].transitTable?.rows).toHaveLength(1);
  });

  it('separates parking/regulated-zone services from other services under different headings', () => {
    const device = buildDevice({ id: 'd1', code: 'A1', serialNumber: 'PAN-1' });
    const parking = buildService({ deviceCode: 'A1', serviceType: 'ORA' });
    const other = buildService({ deviceCode: 'A1', serviceType: 'EESS' });

    const detail = billerComposeInvoiceDetail([device], [], [parking, other]);

    const section = detail.deviceSections[0];
    expect(section.parkingServiceTable?.rows).toHaveLength(1);
    expect(section.otherServiceTable?.rows).toHaveLength(1);
  });

  it('produces a single services section with no device identifier for a customer with no device', () => {
    const service = buildService({ serviceType: 'ORA' });

    const detail = billerComposeInvoiceDetail([], [], [service]);

    expect(detail.hasDeviceList).toBe(false);
    expect(detail.deviceIds).toEqual([]);
    expect(detail.deviceSections).toEqual([]);
    expect(detail.customerLevelSection?.parkingServiceTable?.rows).toHaveLength(1);
  });

  it('prints an unattributable service (customer HAS devices) in a customer-level section, never dropped', () => {
    const device = buildDevice({ id: 'd1', code: 'A1', serialNumber: 'PAN-1' });
    const unattributable = buildService({ deviceCode: 'SOME-OTHER-DEVICE', serviceType: 'EESS' });

    const detail = billerComposeInvoiceDetail([device], [], [unattributable]);

    expect(detail.deviceSections).toEqual([]); // device d1 has no activity of its own
    expect(detail.customerLevelSection?.otherServiceTable?.rows).toHaveLength(1);
  });

  it('prints an unattributable transit (customer HAS devices) in a customer-level section, never dropped', () => {
    const device = buildDevice({ id: 'd1', serialNumber: 'PAN-1' });
    const orphanTransit = buildTransit({ deviceId: 'some-other-device' });

    const detail = billerComposeInvoiceDetail([device], [orphanTransit], []);

    expect(detail.deviceSections).toEqual([]); // device d1 has no activity of its own
    expect(detail.customerLevelSection?.transitTable?.rows).toHaveLength(1);
  });

  it('prints every transit in the customer-level section for a customer with no device', () => {
    const transit = buildTransit({ deviceId: 'any-device' });

    const detail = billerComposeInvoiceDetail([], [transit], []);

    expect(detail.hasDeviceList).toBe(false);
    expect(detail.deviceSections).toEqual([]);
    expect(detail.customerLevelSection?.transitTable?.rows).toHaveLength(1);
  });

  it('is a deliberate non-validation (design D12): a detail total that disagrees with an unrelated summary figure still composes, with no throw', () => {
    const device = buildDevice({ id: 'd1', serialNumber: 'PAN-1' });
    const transits = [buildTransit({ deviceId: 'd1', netAmount: '999.99' })]; // wildly different from any summary line

    expect(() => billerComposeInvoiceDetail([device], transits, [])).not.toThrow();
    const detail = billerComposeInvoiceDetail([device], transits, []);
    expect(detail.deviceSections[0].transitTable?.totalAmount).toBe('999,99 €');
  });
});
