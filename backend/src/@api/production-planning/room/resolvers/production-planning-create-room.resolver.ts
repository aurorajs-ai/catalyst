/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningCreateRoomInput, ProductionPlanningRoom } from '@api/graphql.js';
import { ProductionPlanningCreateRoomHandler } from '@app/production-planning/room/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.room.create')
export class ProductionPlanningCreateRoomResolver {
  constructor(private readonly handler: ProductionPlanningCreateRoomHandler) {}

  @Mutation('productionPlanningCreateRoom')
  async main(
    @Args('payload') payload: ProductionPlanningCreateRoomInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningRoom> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
