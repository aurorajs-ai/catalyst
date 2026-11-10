/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ProductionPlanningDrizzleEquipmentRepository } from './infrastructure/drizzle/production-planning-drizzle-equipment.repository.js';
export { productionPlanningEquipmentTable } from './infrastructure/drizzle/production-planning-drizzle-equipment.schema.js';

// 3 - import services
import { ProductionPlanningCreateEquipmentService } from './application/create/production-planning-create-equipment.service.js';
import { ProductionPlanningDeleteEquipmentByIdService } from './application/delete/production-planning-delete-equipment-by-id.service.js';
import { ProductionPlanningFindEquipmentByIdService } from './application/find/production-planning-find-equipment-by-id.service.js';
import { ProductionPlanningFindEquipmentService } from './application/find/production-planning-find-equipment.service.js';
import { ProductionPlanningGetEquipmentsService } from './application/get/production-planning-get-equipments.service.js';
import { ProductionPlanningPaginateEquipmentsService } from './application/paginate/production-planning-paginate-equipments.service.js';
import { ProductionPlanningUpdateEquipmentByIdService } from './application/update/production-planning-update-equipment-by-id.service.js';

// 4 - import handlers
import { ProductionPlanningCreateEquipmentHandler } from './application/create/production-planning-create-equipment.handler.js';
import { ProductionPlanningDeleteEquipmentByIdHandler } from './application/delete/production-planning-delete-equipment-by-id.handler.js';
import { ProductionPlanningFindEquipmentByIdHandler } from './application/find/production-planning-find-equipment-by-id.handler.js';
import { ProductionPlanningFindEquipmentHandler } from './application/find/production-planning-find-equipment.handler.js';
import { ProductionPlanningGetEquipmentsHandler } from './application/get/production-planning-get-equipments.handler.js';
import { ProductionPlanningPaginateEquipmentsHandler } from './application/paginate/production-planning-paginate-equipments.handler.js';
import { ProductionPlanningUpdateEquipmentByIdHandler } from './application/update/production-planning-update-equipment-by-id.handler.js';

// 5 - export services
export {
  ProductionPlanningCreateEquipmentService,
  ProductionPlanningDeleteEquipmentByIdService,
  ProductionPlanningFindEquipmentByIdService,
  ProductionPlanningFindEquipmentService,
  ProductionPlanningGetEquipmentsService,
  ProductionPlanningPaginateEquipmentsService,
  ProductionPlanningUpdateEquipmentByIdService,
};

// 6 - export handlers
export {
  ProductionPlanningCreateEquipmentHandler,
  ProductionPlanningDeleteEquipmentByIdHandler,
  ProductionPlanningFindEquipmentByIdHandler,
  ProductionPlanningFindEquipmentHandler,
  ProductionPlanningGetEquipmentsHandler,
  ProductionPlanningPaginateEquipmentsHandler,
  ProductionPlanningUpdateEquipmentByIdHandler,
};

export const ProductionPlanningEquipmentHandlers = [
  ProductionPlanningCreateEquipmentHandler,
  ProductionPlanningPaginateEquipmentsHandler,
  ProductionPlanningGetEquipmentsHandler,
  ProductionPlanningFindEquipmentByIdHandler,
  ProductionPlanningFindEquipmentHandler,
  ProductionPlanningUpdateEquipmentByIdHandler,
  ProductionPlanningDeleteEquipmentByIdHandler,
];

export const ProductionPlanningEquipmentServices = [
  ProductionPlanningCreateEquipmentService,
  ProductionPlanningPaginateEquipmentsService,
  ProductionPlanningGetEquipmentsService,
  ProductionPlanningFindEquipmentService,
  ProductionPlanningFindEquipmentByIdService,
  ProductionPlanningUpdateEquipmentByIdService,
  ProductionPlanningDeleteEquipmentByIdService,
];
