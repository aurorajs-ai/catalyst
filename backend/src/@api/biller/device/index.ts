/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
// 1 - export DTOs
export { BillerCreateDeviceDto } from './dto/biller-create-device.dto';
export { BillerDeviceDto } from './dto/biller-device.dto';
export { BillerUpdateDeviceByIdDto } from './dto/biller-update-device-by-id.dto';
export { BillerUpdateDevicesDto } from './dto/biller-update-devices.dto';

// 2 - export controllers
export {
  BillerCreateDeviceController,
  BillerCreateDevicesController,
  BillerDeleteDeviceByIdController,
  BillerDeleteDevicesController,
  BillerFindDeviceByIdController,
  BillerFindDeviceController,
  BillerGetDevicesController,
  BillerPaginateDevicesController,
  BillerUpdateDeviceByIdController,
  BillerUpdateDevicesController,
};

// 3 - export resolvers
export {
  BillerCreateDeviceResolver,
  BillerCreateDevicesResolver,
  BillerDeleteDeviceByIdResolver,
  BillerDeleteDevicesResolver,
  BillerFindDeviceByIdResolver,
  BillerFindDeviceResolver,
  BillerGetDevicesResolver,
  BillerPaginateDevicesResolver,
  BillerUpdateDeviceByIdResolver,
  BillerUpdateDevicesResolver,
};

// 4 - import controllers
import { BillerCreateDeviceController } from './controllers/biller-create-device.controller';
import { BillerCreateDevicesController } from './controllers/biller-create-devices.controller';
import { BillerDeleteDeviceByIdController } from './controllers/biller-delete-device-by-id.controller';
import { BillerDeleteDevicesController } from './controllers/biller-delete-devices.controller';
import { BillerFindDeviceByIdController } from './controllers/biller-find-device-by-id.controller';
import { BillerFindDeviceController } from './controllers/biller-find-device.controller';
import { BillerGetDevicesController } from './controllers/biller-get-devices.controller';
import { BillerPaginateDevicesController } from './controllers/biller-paginate-devices.controller';
import { BillerUpdateDeviceByIdController } from './controllers/biller-update-device-by-id.controller';
import { BillerUpdateDevicesController } from './controllers/biller-update-devices.controller';

// 5 - import resolvers
import { BillerCreateDeviceResolver } from './resolvers/biller-create-device.resolver';
import { BillerCreateDevicesResolver } from './resolvers/biller-create-devices.resolver';
import { BillerDeleteDeviceByIdResolver } from './resolvers/biller-delete-device-by-id.resolver';
import { BillerDeleteDevicesResolver } from './resolvers/biller-delete-devices.resolver';
import { BillerFindDeviceByIdResolver } from './resolvers/biller-find-device-by-id.resolver';
import { BillerFindDeviceResolver } from './resolvers/biller-find-device.resolver';
import { BillerGetDevicesResolver } from './resolvers/biller-get-devices.resolver';
import { BillerPaginateDevicesResolver } from './resolvers/biller-paginate-devices.resolver';
import { BillerUpdateDeviceByIdResolver } from './resolvers/biller-update-device-by-id.resolver';
import { BillerUpdateDevicesResolver } from './resolvers/biller-update-devices.resolver';

export const BillerDeviceApiControllers = [
  BillerCreateDeviceController,
  BillerCreateDevicesController,
  BillerPaginateDevicesController,
  BillerGetDevicesController,
  BillerFindDeviceByIdController,
  BillerFindDeviceController,
  BillerUpdateDeviceByIdController,
  BillerUpdateDevicesController,
  BillerDeleteDeviceByIdController,
  BillerDeleteDevicesController,
];

export const BillerDeviceApiResolvers = [
  BillerCreateDeviceResolver,
  BillerCreateDevicesResolver,
  BillerPaginateDevicesResolver,
  BillerGetDevicesResolver,
  BillerFindDeviceByIdResolver,
  BillerFindDeviceResolver,
  BillerUpdateDeviceByIdResolver,
  BillerUpdateDevicesResolver,
  BillerDeleteDeviceByIdResolver,
  BillerDeleteDevicesResolver,
];
