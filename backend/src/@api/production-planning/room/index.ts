/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
// 1 - export DTOs
export { ProductionPlanningCreateRoomDto } from './dto/production-planning-create-room.dto';
export { ProductionPlanningRoomDto } from './dto/production-planning-room.dto';
export { ProductionPlanningUpdateRoomByIdDto } from './dto/production-planning-update-room-by-id.dto';
export { ProductionPlanningUpdateRoomsDto } from './dto/production-planning-update-rooms.dto';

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
import { ProductionPlanningCreateRoomController } from './controllers/production-planning-create-room.controller';
import { ProductionPlanningDeleteRoomByIdController } from './controllers/production-planning-delete-room-by-id.controller';
import { ProductionPlanningFindRoomByIdController } from './controllers/production-planning-find-room-by-id.controller';
import { ProductionPlanningFindRoomController } from './controllers/production-planning-find-room.controller';
import { ProductionPlanningGetRoomsController } from './controllers/production-planning-get-rooms.controller';
import { ProductionPlanningPaginateRoomsController } from './controllers/production-planning-paginate-rooms.controller';
import { ProductionPlanningUpdateRoomByIdController } from './controllers/production-planning-update-room-by-id.controller';

// 5 - import resolvers
import { ProductionPlanningCreateRoomResolver } from './resolvers/production-planning-create-room.resolver';
import { ProductionPlanningDeleteRoomByIdResolver } from './resolvers/production-planning-delete-room-by-id.resolver';
import { ProductionPlanningFindRoomByIdResolver } from './resolvers/production-planning-find-room-by-id.resolver';
import { ProductionPlanningFindRoomResolver } from './resolvers/production-planning-find-room.resolver';
import { ProductionPlanningGetRoomsResolver } from './resolvers/production-planning-get-rooms.resolver';
import { ProductionPlanningPaginateRoomsResolver } from './resolvers/production-planning-paginate-rooms.resolver';
import { ProductionPlanningUpdateRoomByIdResolver } from './resolvers/production-planning-update-room-by-id.resolver';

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
