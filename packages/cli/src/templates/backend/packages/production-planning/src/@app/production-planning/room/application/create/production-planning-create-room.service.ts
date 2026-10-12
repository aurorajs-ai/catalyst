/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningCreateRoomInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleRoomRepository } from '@app/production-planning/room/infrastructure/drizzle/production-planning-drizzle-room.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateRoomService {
  constructor(private readonly repository: ProductionPlanningDrizzleRoomRepository) {}

  async main(payload: ProductionPlanningCreateRoomInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
