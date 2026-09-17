import { BillerDevice, BillerService } from '@api/graphql';

export interface BillerServiceAttachment {
  byDeviceId: Record<string, BillerService[]>;
  unattributed: BillerService[];
}

/**
 * Design D6: `BillerService.deviceCode` is free text — nothing in the repository resolves it
 * against the device master today, and the device offers two candidate keys: `code` (the CRM
 * identifier) and `serialNumber` (the PAN printed on the device and the PRD's own sample invoice).
 * A service is attached to the device whose `code` matches first, else whose `serialNumber`
 * matches; a service matching neither — or carrying no `deviceCode` at all — falls into
 * `unattributed` rather than being dropped, because the field's own description warns the source
 * may name a device the master does not hold.
 */
export function billerAttachServicesToDevices(
  services: BillerService[],
  devices: BillerDevice[],
): BillerServiceAttachment {
  const byDeviceId: Record<string, BillerService[]> = {};
  const unattributed: BillerService[] = [];

  for (const service of services) {
    const matchedDevice = service.deviceCode
      ? (devices.find((device) => device.code === service.deviceCode) ??
        devices.find((device) => device.serialNumber === service.deviceCode))
      : undefined;

    if (matchedDevice) {
      byDeviceId[matchedDevice.id] = [...(byDeviceId[matchedDevice.id] ?? []), service];
    } else {
      unattributed.push(service);
    }
  }

  return { byDeviceId, unattributed };
}
