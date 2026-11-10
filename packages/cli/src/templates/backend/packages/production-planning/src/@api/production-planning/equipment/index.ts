/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateEquipmentDto } from './dto/production-planning-create-equipment.dto.js';
export { ProductionPlanningEquipmentDto } from './dto/production-planning-equipment.dto.js';
export { ProductionPlanningUpdateEquipmentByIdDto } from './dto/production-planning-update-equipment-by-id.dto.js';
export { ProductionPlanningUpdateEquipmentsDto } from './dto/production-planning-update-equipments.dto.js';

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
import { ProductionPlanningCreateEquipmentController } from './controllers/production-planning-create-equipment.controller.js';
import { ProductionPlanningDeleteEquipmentByIdController } from './controllers/production-planning-delete-equipment-by-id.controller.js';
import { ProductionPlanningFindEquipmentByIdController } from './controllers/production-planning-find-equipment-by-id.controller.js';
import { ProductionPlanningFindEquipmentController } from './controllers/production-planning-find-equipment.controller.js';
import { ProductionPlanningGetEquipmentsController } from './controllers/production-planning-get-equipments.controller.js';
import { ProductionPlanningPaginateEquipmentsController } from './controllers/production-planning-paginate-equipments.controller.js';
import { ProductionPlanningUpdateEquipmentByIdController } from './controllers/production-planning-update-equipment-by-id.controller.js';

// 5 - import resolvers
import { ProductionPlanningCreateEquipmentResolver } from './resolvers/production-planning-create-equipment.resolver.js';
import { ProductionPlanningDeleteEquipmentByIdResolver } from './resolvers/production-planning-delete-equipment-by-id.resolver.js';
import { ProductionPlanningFindEquipmentByIdResolver } from './resolvers/production-planning-find-equipment-by-id.resolver.js';
import { ProductionPlanningFindEquipmentResolver } from './resolvers/production-planning-find-equipment.resolver.js';
import { ProductionPlanningGetEquipmentsResolver } from './resolvers/production-planning-get-equipments.resolver.js';
import { ProductionPlanningPaginateEquipmentsResolver } from './resolvers/production-planning-paginate-equipments.resolver.js';
import { ProductionPlanningUpdateEquipmentByIdResolver } from './resolvers/production-planning-update-equipment-by-id.resolver.js';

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
