/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { LacremDrizzleShipmentRepository } from './infrastructure/drizzle/lacrem-drizzle-shipment.repository.js';
export { lacremShipmentTable } from './infrastructure/drizzle/lacrem-drizzle-shipment.schema.js';

// 3 - import services
import { LacremCreateShipmentService } from './application/create/lacrem-create-shipment.service.js';
import { LacremFindShipmentByIdService } from './application/find/lacrem-find-shipment-by-id.service.js';
import { LacremFindShipmentService } from './application/find/lacrem-find-shipment.service.js';
import { LacremGetShipmentsService } from './application/get/lacrem-get-shipments.service.js';
import { LacremPaginateShipmentsService } from './application/paginate/lacrem-paginate-shipments.service.js';

// 4 - import handlers
import { LacremCreateShipmentHandler } from './application/create/lacrem-create-shipment.handler.js';
import { LacremFindShipmentByIdHandler } from './application/find/lacrem-find-shipment-by-id.handler.js';
import { LacremFindShipmentHandler } from './application/find/lacrem-find-shipment.handler.js';
import { LacremGetShipmentsHandler } from './application/get/lacrem-get-shipments.handler.js';
import { LacremPaginateShipmentsHandler } from './application/paginate/lacrem-paginate-shipments.handler.js';

export const LacremShipmentHandlers = [
  LacremCreateShipmentHandler,
  LacremPaginateShipmentsHandler,
  LacremGetShipmentsHandler,
  LacremFindShipmentByIdHandler,
  LacremFindShipmentHandler,
];

export const LacremShipmentServices = [
  LacremCreateShipmentService,
  LacremPaginateShipmentsService,
  LacremGetShipmentsService,
  LacremFindShipmentService,
  LacremFindShipmentByIdService,
];
// 5 - export services
export {
  LacremCreateShipmentService,
  LacremFindShipmentByIdService,
  LacremFindShipmentService,
  LacremGetShipmentsService,
  LacremPaginateShipmentsService,
};

// 6 - export handlers
export {
  LacremCreateShipmentHandler,
  LacremFindShipmentByIdHandler,
  LacremFindShipmentHandler,
  LacremGetShipmentsHandler,
  LacremPaginateShipmentsHandler,
};

