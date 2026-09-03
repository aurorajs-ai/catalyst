/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { BillerDrizzleDeviceRepository } from './infrastructure/drizzle/biller-drizzle-device.repository';
export { billerDeviceTable } from './infrastructure/drizzle/biller-drizzle-device.schema';

// 3 - import services
import { BillerCreateDeviceService } from './application/create/biller-create-device.service';
import { BillerCreateDevicesService } from './application/create/biller-create-devices.service';
import { BillerDeleteDeviceByIdService } from './application/delete/biller-delete-device-by-id.service';
import { BillerDeleteDevicesService } from './application/delete/biller-delete-devices.service';
import { BillerFindDeviceByIdService } from './application/find/biller-find-device-by-id.service';
import { BillerFindDeviceService } from './application/find/biller-find-device.service';
import { BillerGetDevicesService } from './application/get/biller-get-devices.service';
import { BillerPaginateDevicesService } from './application/paginate/biller-paginate-devices.service';
import { BillerUpdateDeviceByIdService } from './application/update/biller-update-device-by-id.service';
import { BillerUpdateDevicesService } from './application/update/biller-update-devices.service';

// 4 - import handlers
import { BillerCreateDeviceHandler } from './application/create/biller-create-device.handler';
import { BillerCreateDevicesHandler } from './application/create/biller-create-devices.handler';
import { BillerDeleteDeviceByIdHandler } from './application/delete/biller-delete-device-by-id.handler';
import { BillerDeleteDevicesHandler } from './application/delete/biller-delete-devices.handler';
import { BillerFindDeviceByIdHandler } from './application/find/biller-find-device-by-id.handler';
import { BillerFindDeviceHandler } from './application/find/biller-find-device.handler';
import { BillerGetDevicesHandler } from './application/get/biller-get-devices.handler';
import { BillerPaginateDevicesHandler } from './application/paginate/biller-paginate-devices.handler';
import { BillerUpdateDeviceByIdHandler } from './application/update/biller-update-device-by-id.handler';
import { BillerUpdateDevicesHandler } from './application/update/biller-update-devices.handler';

// 5 - export services
export {
  BillerCreateDeviceService,
  BillerCreateDevicesService,
  BillerDeleteDeviceByIdService,
  BillerDeleteDevicesService,
  BillerFindDeviceByIdService,
  BillerFindDeviceService,
  BillerGetDevicesService,
  BillerPaginateDevicesService,
  BillerUpdateDeviceByIdService,
  BillerUpdateDevicesService,
};

// 6 - export handlers
export {
  BillerCreateDeviceHandler,
  BillerCreateDevicesHandler,
  BillerDeleteDeviceByIdHandler,
  BillerDeleteDevicesHandler,
  BillerFindDeviceByIdHandler,
  BillerFindDeviceHandler,
  BillerGetDevicesHandler,
  BillerPaginateDevicesHandler,
  BillerUpdateDeviceByIdHandler,
  BillerUpdateDevicesHandler,
};

export const BillerDeviceHandlers = [
  BillerCreateDeviceHandler,
  BillerCreateDevicesHandler,
  BillerPaginateDevicesHandler,
  BillerGetDevicesHandler,
  BillerFindDeviceByIdHandler,
  BillerFindDeviceHandler,
  BillerUpdateDeviceByIdHandler,
  BillerUpdateDevicesHandler,
  BillerDeleteDeviceByIdHandler,
  BillerDeleteDevicesHandler,
];

export const BillerDeviceServices = [
  BillerCreateDeviceService,
  BillerCreateDevicesService,
  BillerPaginateDevicesService,
  BillerGetDevicesService,
  BillerFindDeviceService,
  BillerFindDeviceByIdService,
  BillerUpdateDeviceByIdService,
  BillerUpdateDevicesService,
  BillerDeleteDeviceByIdService,
  BillerDeleteDevicesService,
];
