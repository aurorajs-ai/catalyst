/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
import { ProductionPlanningDrizzleRoomRepository } from '@app/production-planning/room/infrastructure/drizzle/production-planning-drizzle-room.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteRoomByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleRoomRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const room = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(room.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
