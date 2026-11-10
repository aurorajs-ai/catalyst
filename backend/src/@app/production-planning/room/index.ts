/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ProductionPlanningDrizzleRoomRepository } from './infrastructure/drizzle/production-planning-drizzle-room.repository.js';
export { productionPlanningRoomTable } from './infrastructure/drizzle/production-planning-drizzle-room.schema.js';

// 3 - import services
import { ProductionPlanningCreateRoomService } from './application/create/production-planning-create-room.service.js';
import { ProductionPlanningDeleteRoomByIdService } from './application/delete/production-planning-delete-room-by-id.service.js';
import { ProductionPlanningFindRoomByIdService } from './application/find/production-planning-find-room-by-id.service.js';
import { ProductionPlanningFindRoomService } from './application/find/production-planning-find-room.service.js';
import { ProductionPlanningGetRoomsService } from './application/get/production-planning-get-rooms.service.js';
import { ProductionPlanningPaginateRoomsService } from './application/paginate/production-planning-paginate-rooms.service.js';
import { ProductionPlanningUpdateRoomByIdService } from './application/update/production-planning-update-room-by-id.service.js';

// 4 - import handlers
import { ProductionPlanningCreateRoomHandler } from './application/create/production-planning-create-room.handler.js';
import { ProductionPlanningDeleteRoomByIdHandler } from './application/delete/production-planning-delete-room-by-id.handler.js';
import { ProductionPlanningFindRoomByIdHandler } from './application/find/production-planning-find-room-by-id.handler.js';
import { ProductionPlanningFindRoomHandler } from './application/find/production-planning-find-room.handler.js';
import { ProductionPlanningGetRoomsHandler } from './application/get/production-planning-get-rooms.handler.js';
import { ProductionPlanningPaginateRoomsHandler } from './application/paginate/production-planning-paginate-rooms.handler.js';
import { ProductionPlanningUpdateRoomByIdHandler } from './application/update/production-planning-update-room-by-id.handler.js';

// 5 - export services
export {
  ProductionPlanningCreateRoomService,
  ProductionPlanningDeleteRoomByIdService,
  ProductionPlanningFindRoomByIdService,
  ProductionPlanningFindRoomService,
  ProductionPlanningGetRoomsService,
  ProductionPlanningPaginateRoomsService,
  ProductionPlanningUpdateRoomByIdService,
};

// 6 - export handlers
export {
  ProductionPlanningCreateRoomHandler,
  ProductionPlanningDeleteRoomByIdHandler,
  ProductionPlanningFindRoomByIdHandler,
  ProductionPlanningFindRoomHandler,
  ProductionPlanningGetRoomsHandler,
  ProductionPlanningPaginateRoomsHandler,
  ProductionPlanningUpdateRoomByIdHandler,
};

export const ProductionPlanningRoomHandlers = [
  ProductionPlanningCreateRoomHandler,
  ProductionPlanningPaginateRoomsHandler,
  ProductionPlanningGetRoomsHandler,
  ProductionPlanningFindRoomByIdHandler,
  ProductionPlanningFindRoomHandler,
  ProductionPlanningUpdateRoomByIdHandler,
  ProductionPlanningDeleteRoomByIdHandler,
];

export const ProductionPlanningRoomServices = [
  ProductionPlanningCreateRoomService,
  ProductionPlanningPaginateRoomsService,
  ProductionPlanningGetRoomsService,
  ProductionPlanningFindRoomService,
  ProductionPlanningFindRoomByIdService,
  ProductionPlanningUpdateRoomByIdService,
  ProductionPlanningDeleteRoomByIdService,
];
