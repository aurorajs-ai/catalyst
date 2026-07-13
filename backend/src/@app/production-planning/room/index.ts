/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ProductionPlanningDrizzleRoomRepository } from './infrastructure/drizzle/production-planning-drizzle-room.repository';
export { productionPlanningRoomTable } from './infrastructure/drizzle/production-planning-drizzle-room.schema';

// 3 - import services
import { ProductionPlanningCreateRoomService } from './application/create/production-planning-create-room.service';
import { ProductionPlanningDeleteRoomByIdService } from './application/delete/production-planning-delete-room-by-id.service';
import { ProductionPlanningFindRoomByIdService } from './application/find/production-planning-find-room-by-id.service';
import { ProductionPlanningFindRoomService } from './application/find/production-planning-find-room.service';
import { ProductionPlanningGetRoomsService } from './application/get/production-planning-get-rooms.service';
import { ProductionPlanningPaginateRoomsService } from './application/paginate/production-planning-paginate-rooms.service';
import { ProductionPlanningUpdateRoomByIdService } from './application/update/production-planning-update-room-by-id.service';

// 4 - import handlers
import { ProductionPlanningCreateRoomHandler } from './application/create/production-planning-create-room.handler';
import { ProductionPlanningDeleteRoomByIdHandler } from './application/delete/production-planning-delete-room-by-id.handler';
import { ProductionPlanningFindRoomByIdHandler } from './application/find/production-planning-find-room-by-id.handler';
import { ProductionPlanningFindRoomHandler } from './application/find/production-planning-find-room.handler';
import { ProductionPlanningGetRoomsHandler } from './application/get/production-planning-get-rooms.handler';
import { ProductionPlanningPaginateRoomsHandler } from './application/paginate/production-planning-paginate-rooms.handler';
import { ProductionPlanningUpdateRoomByIdHandler } from './application/update/production-planning-update-room-by-id.handler';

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
