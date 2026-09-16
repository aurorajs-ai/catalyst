import { BillerDevice, BillerService, BillerTransit } from '@api/graphql';
import { billerAddAmounts } from '@app/biller/billing-run/shared';

import { billerAttachServicesToDevices } from './biller-attach-services-to-devices.function';
import { billerFormatAmount } from './biller-format-amount.function';
import { billerFormatDate } from './biller-format-date.function';
import { billerFormatTime } from './biller-format-time.function';

// Neither `BillerService` nor its YAML carries a free-text concept — `serviceType` IS the concept,
// per the field's own description ("ORA: regulated on-street parking. EESS: fuel station. REST:
// catering/restaurant. Drives how the invoice detail groups and labels the line", PRD §4b.3).
const SERVICE_TYPE_CONCEPT: Record<string, string> = {
  ORA: 'Zona regulada',
  EESS: 'Estación de servicio',
  REST: 'Restauración',
};

export interface BillerActivityRowData {
  date: string;
  time: string;
  concept: string;
  amount: string;
  discount: string;
  rawAmount: string;
  rawDiscount: string;
}

export interface BillerActivityTableData {
  rows: BillerActivityRowData[];
  totalAmount: string;
  totalDiscount: string;
}

export interface BillerDeviceSectionData {
  deviceId: string;
  transitTable: BillerActivityTableData | null;
  parkingServiceTable: BillerActivityTableData | null;
  otherServiceTable: BillerActivityTableData | null;
}

export interface BillerCustomerLevelSectionData {
  transitTable: BillerActivityTableData | null;
  parkingServiceTable: BillerActivityTableData | null;
  otherServiceTable: BillerActivityTableData | null;
}

export interface BillerInvoiceDocumentDetail {
  hasDeviceList: boolean;
  deviceIds: string[];
  deviceSections: BillerDeviceSectionData[];
  customerLevelSection: BillerCustomerLevelSectionData | null;
}

/** Design D7: the PAN (`serialNumber`) titles a device's section, falling back to the CRM `code` when absent. */
export function billerDeviceDisplayId(device: BillerDevice): string {
  return device.serialNumber ?? device.code;
}

/**
 * The highway-toll table of PRD 4b.3: date, time, concept, amount and discount, one row per
 * transit ordered by date/time, closed by a total row. Transits are printed exactly as read —
 * unrepriced (BR-BILLER-003) — including a negative credit/bonus row, which moves the total like
 * any other row.
 */
export function billerBuildTransitTable(transits: BillerTransit[]): BillerActivityTableData {
  const sorted = [...transits].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));

  return {
    rows: sorted.map((transit) => ({
      date: billerFormatDate(transit.occurredAt),
      time: billerFormatTime(transit.occurredAt),
      concept: transit.description ?? '',
      amount: billerFormatAmount(transit.netAmount),
      discount: billerFormatAmount(transit.discountAmount),
      rawAmount: transit.netAmount,
      rawDiscount: transit.discountAmount,
    })),
    totalAmount: billerFormatAmount(
      billerAddAmounts(...transits.map((transit) => transit.netAmount)),
    ),
    totalDiscount: billerFormatAmount(
      billerAddAmounts(...transits.map((transit) => transit.discountAmount)),
    ),
  };
}

/** Same table shape as `billerBuildTransitTable` (PRD 4b.3), for one kind of service consumption. */
export function billerBuildServiceTable(services: BillerService[]): BillerActivityTableData {
  const sorted = [...services].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));

  return {
    rows: sorted.map((service) => ({
      date: billerFormatDate(service.occurredAt),
      time: billerFormatTime(service.occurredAt),
      concept: SERVICE_TYPE_CONCEPT[service.serviceType] ?? service.serviceType,
      amount: billerFormatAmount(service.amount),
      discount: billerFormatAmount(service.discountAmount ?? '0.00'),
      rawAmount: service.amount,
      rawDiscount: service.discountAmount ?? '0.00',
    })),
    totalAmount: billerFormatAmount(billerAddAmounts(...services.map((service) => service.amount))),
    totalDiscount: billerFormatAmount(
      billerAddAmounts(...services.map((service) => service.discountAmount ?? '0.00')),
    ),
  };
}

/** ORA is "parking and regulated-zone"; EESS/REST are "other services" (PRD 4b.3, field description). */
function groupServicesByKind(services: BillerService[]): {
  parking: BillerService[];
  other: BillerService[];
} {
  return {
    parking: services.filter((service) => service.serviceType === 'ORA'),
    other: services.filter((service) => service.serviceType !== 'ORA'),
  };
}

function buildActivitySection(services: BillerService[]): {
  parkingServiceTable: BillerActivityTableData | null;
  otherServiceTable: BillerActivityTableData | null;
} {
  const { parking, other } = groupServicesByKind(services);
  return {
    parkingServiceTable: parking.length > 0 ? billerBuildServiceTable(parking) : null,
    otherServiceTable: other.length > 0 ? billerBuildServiceTable(other) : null,
  };
}

/**
 * Splits transits by their (real FK) `deviceId` against the known device list — symmetric with
 * `billerAttachServicesToDevices`, whose `unattributed` bucket design D6 justifies as "never
 * dropped". A transit is a summary-page amount too (`Peajes Autopistas`), so a transit whose device
 * is absent from `devices` must still land somewhere printed, not vanish silently.
 */
function partitionTransitsByDevice(
  transits: BillerTransit[],
  devices: BillerDevice[],
): { byDeviceId: Record<string, BillerTransit[]>; unattributed: BillerTransit[] } {
  const deviceIds = new Set(devices.map((device) => device.id));
  const byDeviceId: Record<string, BillerTransit[]> = {};
  const unattributed: BillerTransit[] = [];

  for (const transit of transits) {
    if (deviceIds.has(transit.deviceId)) {
      byDeviceId[transit.deviceId] = [...(byDeviceId[transit.deviceId] ?? []), transit];
    } else {
      unattributed.push(transit);
    }
  }

  return { byDeviceId, unattributed };
}

/**
 * One section per device WITH activity in the period (transits and/or attached services); a device
 * with none is listed in the device list but gets no section of its own.
 */
function buildDeviceSections(
  devices: BillerDevice[],
  transitsByDeviceId: Record<string, BillerTransit[]>,
  attachment: Record<string, BillerService[]>,
): BillerDeviceSectionData[] {
  const sections: BillerDeviceSectionData[] = [];

  for (const device of devices) {
    const deviceTransits = transitsByDeviceId[device.id] ?? [];
    const deviceServices = attachment[device.id] ?? [];
    if (deviceTransits.length === 0 && deviceServices.length === 0) continue;

    sections.push({
      deviceId: billerDeviceDisplayId(device),
      transitTable: deviceTransits.length > 0 ? billerBuildTransitTable(deviceTransits) : null,
      ...buildActivitySection(deviceServices),
    });
  }

  return sections;
}

/**
 * The whole detail (PRD 4b.3): the device list and one section per active device when the customer
 * HAS devices (design D6/D7); a single, un-PAN'd services section when it does not. Either way, a
 * service the two-key match cannot attribute lands in a CUSTOMER-level section — never dropped
 * (design D6). This function performs NO validation against the summary page (design D12): it reads
 * only what it is given and never throws over a discrepancy it cannot see from here.
 */
export function billerComposeInvoiceDetail(
  devices: BillerDevice[],
  transits: BillerTransit[],
  services: BillerService[],
): BillerInvoiceDocumentDetail {
  if (devices.length === 0) {
    const hasCustomerLevelActivity = services.length > 0 || transits.length > 0;
    return {
      hasDeviceList: false,
      deviceIds: [],
      deviceSections: [],
      customerLevelSection: hasCustomerLevelActivity
        ? {
            transitTable: transits.length > 0 ? billerBuildTransitTable(transits) : null,
            ...buildActivitySection(services),
          }
        : null,
    };
  }

  // PRD 4b.4: "una sección DETALLE DISPOSITIVO por PAN, en orden de PAN" — the query has no ORDER
  // BY, so the document orders both the device list and the sections itself, by the same
  // identifier it prints (design D7: `serialNumber`, falling back to `code`).
  const devicesByPan = [...devices].sort((a, b) =>
    billerDeviceDisplayId(a).localeCompare(billerDeviceDisplayId(b)),
  );

  const transitPartition = partitionTransitsByDevice(transits, devicesByPan);
  const attachment = billerAttachServicesToDevices(services, devicesByPan);
  const hasCustomerLevelActivity =
    attachment.unattributed.length > 0 || transitPartition.unattributed.length > 0;

  return {
    hasDeviceList: true,
    deviceIds: devicesByPan.map(billerDeviceDisplayId),
    deviceSections: buildDeviceSections(devicesByPan, transitPartition.byDeviceId, attachment.byDeviceId),
    customerLevelSection: hasCustomerLevelActivity
      ? {
          transitTable:
            transitPartition.unattributed.length > 0
              ? billerBuildTransitTable(transitPartition.unattributed)
              : null,
          ...buildActivitySection(attachment.unattributed),
        }
      : null,
  };
}
