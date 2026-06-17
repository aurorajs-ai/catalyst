/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { LacremShipmentModel } from './infrastructure/sequelize/lacrem-sequelize-shipment.model';
export { LacremSequelizeShipmentRepository } from './infrastructure/sequelize/lacrem-sequelize-shipment.repository';

// 3 - export services
export {
  LacremCreateShipmentService,
  LacremFindShipmentByIdService,
  LacremFindShipmentService,
  LacremGetShipmentsService,
  LacremPaginateShipmentsService,
};

// 4 - export handlers
export {
  LacremCreateShipmentHandler,
  LacremFindShipmentByIdHandler,
  LacremFindShipmentHandler,
  LacremGetShipmentsHandler,
  LacremPaginateShipmentsHandler,
};

// 5 - import services
import { LacremCreateShipmentService } from './application/create/lacrem-create-shipment.service';
import { LacremFindShipmentByIdService } from './application/find/lacrem-find-shipment-by-id.service';
import { LacremFindShipmentService } from './application/find/lacrem-find-shipment.service';
import { LacremGetShipmentsService } from './application/get/lacrem-get-shipments.service';
import { LacremPaginateShipmentsService } from './application/paginate/lacrem-paginate-shipments.service';

// 6 - import handlers
import { LacremCreateShipmentHandler } from './application/create/lacrem-create-shipment.handler';
import { LacremFindShipmentByIdHandler } from './application/find/lacrem-find-shipment-by-id.handler';
import { LacremFindShipmentHandler } from './application/find/lacrem-find-shipment.handler';
import { LacremGetShipmentsHandler } from './application/get/lacrem-get-shipments.handler';
import { LacremPaginateShipmentsHandler } from './application/paginate/lacrem-paginate-shipments.handler';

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
