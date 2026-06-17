/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem/shipment.aurora.yaml
 */
// 1 - export DTOs
export { LacremCreateShipmentDto } from './dto/lacrem-create-shipment.dto';
export { LacremShipmentDto } from './dto/lacrem-shipment.dto';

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
import { LacremCreateShipmentController } from './controllers/lacrem-create-shipment.controller';
import { LacremFindShipmentByIdController } from './controllers/lacrem-find-shipment-by-id.controller';
import { LacremFindShipmentController } from './controllers/lacrem-find-shipment.controller';
import { LacremGetShipmentsController } from './controllers/lacrem-get-shipments.controller';
import { LacremPaginateShipmentsController } from './controllers/lacrem-paginate-shipments.controller';

// 5 - import resolvers
import { LacremCreateShipmentResolver } from './resolvers/lacrem-create-shipment.resolver';
import { LacremFindShipmentByIdResolver } from './resolvers/lacrem-find-shipment-by-id.resolver';
import { LacremFindShipmentResolver } from './resolvers/lacrem-find-shipment.resolver';
import { LacremGetShipmentsResolver } from './resolvers/lacrem-get-shipments.resolver';
import { LacremPaginateShipmentsResolver } from './resolvers/lacrem-paginate-shipments.resolver';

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
