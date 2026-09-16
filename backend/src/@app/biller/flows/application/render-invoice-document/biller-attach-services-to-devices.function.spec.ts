import { BillerDevice, BillerService } from '@api/graphql';

import { billerAttachServicesToDevices } from './biller-attach-services-to-devices.function';

function buildDevice(overrides: Partial<BillerDevice>): BillerDevice {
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

function buildService(overrides: Partial<BillerService>): BillerService {
  return {
    id: `service-${Math.random()}`,
    requestId: 'req-1',
    customerId: 'customer-1',
    serviceType: 'ORA',
    // DB shape: `timestamp(mode:'string', withTimezone:true)` returns `YYYY-MM-DD HH:mm:ss+00`.
    occurredAt: '2025-07-10 09:00:00+00',
    amount: '1.50',
    ...overrides,
  } as BillerService;
}

describe('billerAttachServicesToDevices (design D6)', () => {
  it('attaches a service whose deviceCode matches the device CRM code', () => {
    const device = buildDevice({ id: 'device-1', code: 'A1', serialNumber: 'PAN-1' });
    const service = buildService({ id: 's1', deviceCode: 'A1' });

    const result = billerAttachServicesToDevices([service], [device]);

    expect(result.byDeviceId['device-1']).toEqual([service]);
    expect(result.unattributed).toEqual([]);
  });

  it('attaches a service whose deviceCode matches the device serialNumber (PAN)', () => {
    const device = buildDevice({ id: 'device-1', code: 'A1', serialNumber: 'PAN-1' });
    const service = buildService({ id: 's1', deviceCode: 'PAN-1' });

    const result = billerAttachServicesToDevices([service], [device]);

    expect(result.byDeviceId['device-1']).toEqual([service]);
  });

  it('tries the CRM code before the serialNumber', () => {
    const codeMatch = buildDevice({ id: 'device-code', code: 'SHARED', serialNumber: 'OTHER' });
    const serialMatch = buildDevice({
      id: 'device-serial',
      code: 'OTHER2',
      serialNumber: 'SHARED',
    });
    const service = buildService({ id: 's1', deviceCode: 'SHARED' });

    const result = billerAttachServicesToDevices([service], [codeMatch, serialMatch]);

    expect(result.byDeviceId['device-code']).toEqual([service]);
    expect(result.byDeviceId['device-serial']).toBeUndefined();
  });

  it('falls a service with no matching device into the customer-level unattributed list, never dropped', () => {
    const device = buildDevice({ id: 'device-1', code: 'A1', serialNumber: 'PAN-1' });
    const service = buildService({ id: 's1', deviceCode: 'UNKNOWN-DEVICE' });

    const result = billerAttachServicesToDevices([service], [device]);

    expect(result.unattributed).toEqual([service]);
    expect(result.byDeviceId['device-1']).toBeUndefined();
  });

  it('falls a service with no deviceCode at all into the unattributed list', () => {
    const service = buildService({ id: 's1', deviceCode: null });

    const result = billerAttachServicesToDevices([service], []);

    expect(result.unattributed).toEqual([service]);
  });

  it('never drops a service: every input service appears exactly once, attached or unattributed', () => {
    const device = buildDevice({ id: 'device-1', code: 'A1', serialNumber: 'PAN-1' });
    const attached = buildService({ id: 's-attached', deviceCode: 'A1' });
    const unattributed = buildService({ id: 's-unattributed', deviceCode: 'NOPE' });

    const result = billerAttachServicesToDevices([attached, unattributed], [device]);

    const allOutputServices = [...Object.values(result.byDeviceId).flat(), ...result.unattributed];
    expect(allOutputServices).toHaveLength(2);
    expect(allOutputServices.map((s) => s.id).sort()).toEqual(['s-attached', 's-unattributed']);
  });
});
