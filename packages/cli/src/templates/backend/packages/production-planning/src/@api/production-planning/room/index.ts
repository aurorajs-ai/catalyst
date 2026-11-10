/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateRoomDto } from './dto/production-planning-create-room.dto.js';
export { ProductionPlanningRoomDto } from './dto/production-planning-room.dto.js';
export { ProductionPlanningUpdateRoomByIdDto } from './dto/production-planning-update-room-by-id.dto.js';
export { ProductionPlanningUpdateRoomsDto } from './dto/production-planning-update-rooms.dto.js';

// 2 - export controllers
export {
  ProductionPlanningCreateRoomController,
  ProductionPlanningDeleteRoomByIdController,
  ProductionPlanningFindRoomByIdController,
  ProductionPlanningFindRoomController,
  ProductionPlanningGetRoomsController,
  ProductionPlanningPaginateRoomsController,
  ProductionPlanningUpdateRoomByIdController,
};

// 3 - export resolvers
export {
  ProductionPlanningCreateRoomResolver,
  ProductionPlanningDeleteRoomByIdResolver,
  ProductionPlanningFindRoomByIdResolver,
  ProductionPlanningFindRoomResolver,
  ProductionPlanningGetRoomsResolver,
  ProductionPlanningPaginateRoomsResolver,
  ProductionPlanningUpdateRoomByIdResolver,
};

// 4 - import controllers
import { ProductionPlanningCreateRoomController } from './controllers/production-planning-create-room.controller.js';
import { ProductionPlanningDeleteRoomByIdController } from './controllers/production-planning-delete-room-by-id.controller.js';
import { ProductionPlanningFindRoomByIdController } from './controllers/production-planning-find-room-by-id.controller.js';
import { ProductionPlanningFindRoomController } from './controllers/production-planning-find-room.controller.js';
import { ProductionPlanningGetRoomsController } from './controllers/production-planning-get-rooms.controller.js';
import { ProductionPlanningPaginateRoomsController } from './controllers/production-planning-paginate-rooms.controller.js';
import { ProductionPlanningUpdateRoomByIdController } from './controllers/production-planning-update-room-by-id.controller.js';

// 5 - import resolvers
import { ProductionPlanningCreateRoomResolver } from './resolvers/production-planning-create-room.resolver.js';
import { ProductionPlanningDeleteRoomByIdResolver } from './resolvers/production-planning-delete-room-by-id.resolver.js';
import { ProductionPlanningFindRoomByIdResolver } from './resolvers/production-planning-find-room-by-id.resolver.js';
import { ProductionPlanningFindRoomResolver } from './resolvers/production-planning-find-room.resolver.js';
import { ProductionPlanningGetRoomsResolver } from './resolvers/production-planning-get-rooms.resolver.js';
import { ProductionPlanningPaginateRoomsResolver } from './resolvers/production-planning-paginate-rooms.resolver.js';
import { ProductionPlanningUpdateRoomByIdResolver } from './resolvers/production-planning-update-room-by-id.resolver.js';

export const ProductionPlanningRoomApiControllers = [
  ProductionPlanningCreateRoomController,
  ProductionPlanningPaginateRoomsController,
  ProductionPlanningGetRoomsController,
  ProductionPlanningFindRoomByIdController,
  ProductionPlanningFindRoomController,
  ProductionPlanningUpdateRoomByIdController,
  ProductionPlanningDeleteRoomByIdController,
];

export const ProductionPlanningRoomApiResolvers = [
  ProductionPlanningCreateRoomResolver,
  ProductionPlanningPaginateRoomsResolver,
  ProductionPlanningGetRoomsResolver,
  ProductionPlanningFindRoomByIdResolver,
  ProductionPlanningFindRoomResolver,
  ProductionPlanningUpdateRoomByIdResolver,
  ProductionPlanningDeleteRoomByIdResolver,
];
