/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateEquipmentProcessDto } from './dto/production-planning-create-equipment-process.dto';
export { ProductionPlanningEquipmentProcessDto } from './dto/production-planning-equipment-process.dto';
export { ProductionPlanningUpdateEquipmentProcessByIdDto } from './dto/production-planning-update-equipment-process-by-id.dto';
export { ProductionPlanningUpdateEquipmentsProcessesDto } from './dto/production-planning-update-equipments-processes.dto';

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
import { ProductionPlanningCreateEquipmentProcessController } from './controllers/production-planning-create-equipment-process.controller';
import { ProductionPlanningCreateEquipmentsProcessesController } from './controllers/production-planning-create-equipments-processes.controller';
import { ProductionPlanningDeleteEquipmentProcessByIdController } from './controllers/production-planning-delete-equipment-process-by-id.controller';
import { ProductionPlanningDeleteEquipmentsProcessesController } from './controllers/production-planning-delete-equipments-processes.controller';
import { ProductionPlanningFindEquipmentProcessByIdController } from './controllers/production-planning-find-equipment-process-by-id.controller';
import { ProductionPlanningFindEquipmentProcessController } from './controllers/production-planning-find-equipment-process.controller';
import { ProductionPlanningGetEquipmentsProcessesController } from './controllers/production-planning-get-equipments-processes.controller';
import { ProductionPlanningPaginateEquipmentsProcessesController } from './controllers/production-planning-paginate-equipments-processes.controller';
import { ProductionPlanningUpdateEquipmentProcessByIdController } from './controllers/production-planning-update-equipment-process-by-id.controller';

// 5 - import resolvers
import { ProductionPlanningCreateEquipmentProcessResolver } from './resolvers/production-planning-create-equipment-process.resolver';
import { ProductionPlanningCreateEquipmentsProcessesResolver } from './resolvers/production-planning-create-equipments-processes.resolver';
import { ProductionPlanningDeleteEquipmentProcessByIdResolver } from './resolvers/production-planning-delete-equipment-process-by-id.resolver';
import { ProductionPlanningDeleteEquipmentsProcessesResolver } from './resolvers/production-planning-delete-equipments-processes.resolver';
import { ProductionPlanningFindEquipmentProcessByIdResolver } from './resolvers/production-planning-find-equipment-process-by-id.resolver';
import { ProductionPlanningFindEquipmentProcessResolver } from './resolvers/production-planning-find-equipment-process.resolver';
import { ProductionPlanningGetEquipmentsProcessesResolver } from './resolvers/production-planning-get-equipments-processes.resolver';
import { ProductionPlanningPaginateEquipmentsProcessesResolver } from './resolvers/production-planning-paginate-equipments-processes.resolver';
import { ProductionPlanningUpdateEquipmentProcessByIdResolver } from './resolvers/production-planning-update-equipment-process-by-id.resolver';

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
