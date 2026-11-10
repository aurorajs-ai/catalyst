/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
import { ProductionPlanningRoom } from '@api/graphql.js';
import { ProductionPlanningDrizzleRoomRepository } from '@app/production-planning/room/infrastructure/drizzle/production-planning-drizzle-room.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetRoomsService {
  constructor(private readonly repository: ProductionPlanningDrizzleRoomRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningRoom[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
