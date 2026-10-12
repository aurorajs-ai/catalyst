/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateEquipmentProcessDto } from './dto/production-planning-create-equipment-process.dto.js';
export { ProductionPlanningEquipmentProcessDto } from './dto/production-planning-equipment-process.dto.js';
export { ProductionPlanningUpdateEquipmentProcessByIdDto } from './dto/production-planning-update-equipment-process-by-id.dto.js';
export { ProductionPlanningUpdateEquipmentsProcessesDto } from './dto/production-planning-update-equipments-processes.dto.js';

// 2 - export controllers
export {
  ProductionPlanningCreateEquipmentProcessController,
  ProductionPlanningCreateEquipmentsProcessesController,
  ProductionPlanningDeleteEquipmentProcessByIdController,
  ProductionPlanningDeleteEquipmentsProcessesController,
  ProductionPlanningFindEquipmentProcessByIdController,
  ProductionPlanningFindEquipmentProcessController,
  ProductionPlanningGetEquipmentsProcessesController,
  ProductionPlanningPaginateEquipmentsProcessesController,
  ProductionPlanningUpdateEquipmentProcessByIdController,
};

// 3 - export resolvers
export {
  ProductionPlanningCreateEquipmentProcessResolver,
  ProductionPlanningCreateEquipmentsProcessesResolver,
  ProductionPlanningDeleteEquipmentProcessByIdResolver,
  ProductionPlanningDeleteEquipmentsProcessesResolver,
  ProductionPlanningFindEquipmentProcessByIdResolver,
  ProductionPlanningFindEquipmentProcessResolver,
  ProductionPlanningGetEquipmentsProcessesResolver,
  ProductionPlanningPaginateEquipmentsProcessesResolver,
  ProductionPlanningUpdateEquipmentProcessByIdResolver,
};

// 4 - import controllers
import { ProductionPlanningCreateEquipmentProcessController } from './controllers/production-planning-create-equipment-process.controller.js';
import { ProductionPlanningCreateEquipmentsProcessesController } from './controllers/production-planning-create-equipments-processes.controller.js';
import { ProductionPlanningDeleteEquipmentProcessByIdController } from './controllers/production-planning-delete-equipment-process-by-id.controller.js';
import { ProductionPlanningDeleteEquipmentsProcessesController } from './controllers/production-planning-delete-equipments-processes.controller.js';
import { ProductionPlanningFindEquipmentProcessByIdController } from './controllers/production-planning-find-equipment-process-by-id.controller.js';
import { ProductionPlanningFindEquipmentProcessController } from './controllers/production-planning-find-equipment-process.controller.js';
import { ProductionPlanningGetEquipmentsProcessesController } from './controllers/production-planning-get-equipments-processes.controller.js';
import { ProductionPlanningPaginateEquipmentsProcessesController } from './controllers/production-planning-paginate-equipments-processes.controller.js';
import { ProductionPlanningUpdateEquipmentProcessByIdController } from './controllers/production-planning-update-equipment-process-by-id.controller.js';

// 5 - import resolvers
import { ProductionPlanningCreateEquipmentProcessResolver } from './resolvers/production-planning-create-equipment-process.resolver.js';
import { ProductionPlanningCreateEquipmentsProcessesResolver } from './resolvers/production-planning-create-equipments-processes.resolver.js';
import { ProductionPlanningDeleteEquipmentProcessByIdResolver } from './resolvers/production-planning-delete-equipment-process-by-id.resolver.js';
import { ProductionPlanningDeleteEquipmentsProcessesResolver } from './resolvers/production-planning-delete-equipments-processes.resolver.js';
import { ProductionPlanningFindEquipmentProcessByIdResolver } from './resolvers/production-planning-find-equipment-process-by-id.resolver.js';
import { ProductionPlanningFindEquipmentProcessResolver } from './resolvers/production-planning-find-equipment-process.resolver.js';
import { ProductionPlanningGetEquipmentsProcessesResolver } from './resolvers/production-planning-get-equipments-processes.resolver.js';
import { ProductionPlanningPaginateEquipmentsProcessesResolver } from './resolvers/production-planning-paginate-equipments-processes.resolver.js';
import { ProductionPlanningUpdateEquipmentProcessByIdResolver } from './resolvers/production-planning-update-equipment-process-by-id.resolver.js';

export const ProductionPlanningEquipmentProcessApiControllers = [
  ProductionPlanningCreateEquipmentProcessController,
  ProductionPlanningCreateEquipmentsProcessesController,
  ProductionPlanningPaginateEquipmentsProcessesController,
  ProductionPlanningGetEquipmentsProcessesController,
  ProductionPlanningFindEquipmentProcessByIdController,
  ProductionPlanningFindEquipmentProcessController,
  ProductionPlanningUpdateEquipmentProcessByIdController,
  ProductionPlanningDeleteEquipmentProcessByIdController,
  ProductionPlanningDeleteEquipmentsProcessesController,
];

export const ProductionPlanningEquipmentProcessApiResolvers = [
  ProductionPlanningCreateEquipmentProcessResolver,
  ProductionPlanningCreateEquipmentsProcessesResolver,
  ProductionPlanningPaginateEquipmentsProcessesResolver,
  ProductionPlanningGetEquipmentsProcessesResolver,
  ProductionPlanningFindEquipmentProcessByIdResolver,
  ProductionPlanningFindEquipmentProcessResolver,
  ProductionPlanningUpdateEquipmentProcessByIdResolver,
  ProductionPlanningDeleteEquipmentProcessByIdResolver,
  ProductionPlanningDeleteEquipmentsProcessesResolver,
];
