/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateEquipmentDto } from './dto/production-planning-create-equipment.dto';
export { ProductionPlanningEquipmentDto } from './dto/production-planning-equipment.dto';
export { ProductionPlanningUpdateEquipmentByIdDto } from './dto/production-planning-update-equipment-by-id.dto';
export { ProductionPlanningUpdateEquipmentsDto } from './dto/production-planning-update-equipments.dto';

// 2 - export controllers
export {
  ProductionPlanningCreateEquipmentController,
  ProductionPlanningDeleteEquipmentByIdController,
  ProductionPlanningFindEquipmentByIdController,
  ProductionPlanningFindEquipmentController,
  ProductionPlanningGetEquipmentsController,
  ProductionPlanningPaginateEquipmentsController,
  ProductionPlanningUpdateEquipmentByIdController,
};

// 3 - export resolvers
export {
  ProductionPlanningCreateEquipmentResolver,
  ProductionPlanningDeleteEquipmentByIdResolver,
  ProductionPlanningFindEquipmentByIdResolver,
  ProductionPlanningFindEquipmentResolver,
  ProductionPlanningGetEquipmentsResolver,
  ProductionPlanningPaginateEquipmentsResolver,
  ProductionPlanningUpdateEquipmentByIdResolver,
};

// 4 - import controllers
import { ProductionPlanningCreateEquipmentController } from './controllers/production-planning-create-equipment.controller';
import { ProductionPlanningDeleteEquipmentByIdController } from './controllers/production-planning-delete-equipment-by-id.controller';
import { ProductionPlanningFindEquipmentByIdController } from './controllers/production-planning-find-equipment-by-id.controller';
import { ProductionPlanningFindEquipmentController } from './controllers/production-planning-find-equipment.controller';
import { ProductionPlanningGetEquipmentsController } from './controllers/production-planning-get-equipments.controller';
import { ProductionPlanningPaginateEquipmentsController } from './controllers/production-planning-paginate-equipments.controller';
import { ProductionPlanningUpdateEquipmentByIdController } from './controllers/production-planning-update-equipment-by-id.controller';

// 5 - import resolvers
import { ProductionPlanningCreateEquipmentResolver } from './resolvers/production-planning-create-equipment.resolver';
import { ProductionPlanningDeleteEquipmentByIdResolver } from './resolvers/production-planning-delete-equipment-by-id.resolver';
import { ProductionPlanningFindEquipmentByIdResolver } from './resolvers/production-planning-find-equipment-by-id.resolver';
import { ProductionPlanningFindEquipmentResolver } from './resolvers/production-planning-find-equipment.resolver';
import { ProductionPlanningGetEquipmentsResolver } from './resolvers/production-planning-get-equipments.resolver';
import { ProductionPlanningPaginateEquipmentsResolver } from './resolvers/production-planning-paginate-equipments.resolver';
import { ProductionPlanningUpdateEquipmentByIdResolver } from './resolvers/production-planning-update-equipment-by-id.resolver';

export const ProductionPlanningEquipmentApiControllers = [
  ProductionPlanningCreateEquipmentController,
  ProductionPlanningPaginateEquipmentsController,
  ProductionPlanningGetEquipmentsController,
  ProductionPlanningFindEquipmentByIdController,
  ProductionPlanningFindEquipmentController,
  ProductionPlanningUpdateEquipmentByIdController,
  ProductionPlanningDeleteEquipmentByIdController,
];

export const ProductionPlanningEquipmentApiResolvers = [
  ProductionPlanningCreateEquipmentResolver,
  ProductionPlanningPaginateEquipmentsResolver,
  ProductionPlanningGetEquipmentsResolver,
  ProductionPlanningFindEquipmentByIdResolver,
  ProductionPlanningFindEquipmentResolver,
  ProductionPlanningUpdateEquipmentByIdResolver,
  ProductionPlanningDeleteEquipmentByIdResolver,
];
