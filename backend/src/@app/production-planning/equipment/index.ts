/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ProductionPlanningDrizzleEquipmentRepository } from './infrastructure/drizzle/production-planning-drizzle-equipment.repository';
export { productionPlanningEquipmentTable } from './infrastructure/drizzle/production-planning-drizzle-equipment.schema';

// 3 - import services
import { ProductionPlanningCreateEquipmentService } from './application/create/production-planning-create-equipment.service';
import { ProductionPlanningDeleteEquipmentByIdService } from './application/delete/production-planning-delete-equipment-by-id.service';
import { ProductionPlanningFindEquipmentByIdService } from './application/find/production-planning-find-equipment-by-id.service';
import { ProductionPlanningFindEquipmentService } from './application/find/production-planning-find-equipment.service';
import { ProductionPlanningGetEquipmentsService } from './application/get/production-planning-get-equipments.service';
import { ProductionPlanningPaginateEquipmentsService } from './application/paginate/production-planning-paginate-equipments.service';
import { ProductionPlanningUpdateEquipmentByIdService } from './application/update/production-planning-update-equipment-by-id.service';

// 4 - import handlers
import { ProductionPlanningCreateEquipmentHandler } from './application/create/production-planning-create-equipment.handler';
import { ProductionPlanningDeleteEquipmentByIdHandler } from './application/delete/production-planning-delete-equipment-by-id.handler';
import { ProductionPlanningFindEquipmentByIdHandler } from './application/find/production-planning-find-equipment-by-id.handler';
import { ProductionPlanningFindEquipmentHandler } from './application/find/production-planning-find-equipment.handler';
import { ProductionPlanningGetEquipmentsHandler } from './application/get/production-planning-get-equipments.handler';
import { ProductionPlanningPaginateEquipmentsHandler } from './application/paginate/production-planning-paginate-equipments.handler';
import { ProductionPlanningUpdateEquipmentByIdHandler } from './application/update/production-planning-update-equipment-by-id.handler';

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
