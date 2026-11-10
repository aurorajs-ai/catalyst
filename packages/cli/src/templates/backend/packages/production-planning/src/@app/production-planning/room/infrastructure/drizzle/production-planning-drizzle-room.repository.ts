/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
import {
  ProductionPlanningCreateRoomInput,
  ProductionPlanningRoom,
  ProductionPlanningUpdateRoomByIdInput,
  ProductionPlanningUpdateRoomsInput,
} from '@api/graphql.js';
import { productionPlanningRoomTable } from '@app/production-planning/room/infrastructure/drizzle/production-planning-drizzle-room.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleRoomRepository extends DrizzleCatalystRepository<
  typeof productionPlanningRoomTable.$inferSelect,
  ProductionPlanningRoom,
  ProductionPlanningCreateRoomInput,
  ProductionPlanningUpdateRoomByIdInput,
  ProductionPlanningUpdateRoomsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningRoomTable;
    this.queryKey = 'productionPlanningRoom';
    this.aggregateName = 'ProductionPlanningRoom';
  }
}
