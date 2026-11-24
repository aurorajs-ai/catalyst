/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
// 1 - export DTOs
export { LacremCreateShipmentDto } from './dto/lacrem-create-shipment.dto.js';
export { LacremShipmentDto } from './dto/lacrem-shipment.dto.js';

// 2 - export controllers
export {
  LacremCreateShipmentController,
  LacremFindShipmentByIdController,
  LacremFindShipmentController,
  LacremGetShipmentsController,
  LacremPaginateShipmentsController,
};

// 3 - export resolvers
export {
  LacremCreateShipmentResolver,
  LacremFindShipmentByIdResolver,
  LacremFindShipmentResolver,
  LacremGetShipmentsResolver,
  LacremPaginateShipmentsResolver,
};

// 4 - import controllers
import { LacremCreateShipmentController } from './controllers/lacrem-create-shipment.controller.js';
import { LacremFindShipmentByIdController } from './controllers/lacrem-find-shipment-by-id.controller.js';
import { LacremFindShipmentController } from './controllers/lacrem-find-shipment.controller.js';
import { LacremGetShipmentsController } from './controllers/lacrem-get-shipments.controller.js';
import { LacremPaginateShipmentsController } from './controllers/lacrem-paginate-shipments.controller.js';

// 5 - import resolvers
import { LacremCreateShipmentResolver } from './resolvers/lacrem-create-shipment.resolver.js';
import { LacremFindShipmentByIdResolver } from './resolvers/lacrem-find-shipment-by-id.resolver.js';
import { LacremFindShipmentResolver } from './resolvers/lacrem-find-shipment.resolver.js';
import { LacremGetShipmentsResolver } from './resolvers/lacrem-get-shipments.resolver.js';
import { LacremPaginateShipmentsResolver } from './resolvers/lacrem-paginate-shipments.resolver.js';

export const LacremShipmentApiControllers = [
  LacremCreateShipmentController,
  LacremPaginateShipmentsController,
  LacremGetShipmentsController,
  LacremFindShipmentByIdController,
  LacremFindShipmentController,
];

export const LacremShipmentApiResolvers = [
  LacremCreateShipmentResolver,
  LacremPaginateShipmentsResolver,
  LacremGetShipmentsResolver,
  LacremFindShipmentByIdResolver,
  LacremFindShipmentResolver,
];
