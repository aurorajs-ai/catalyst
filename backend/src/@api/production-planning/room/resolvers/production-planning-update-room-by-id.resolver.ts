/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningRoom, ProductionPlanningUpdateRoomByIdInput } from '@api/graphql';
import { ProductionPlanningUpdateRoomByIdHandler } from '@app/production-planning/room';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.room.update')
export class ProductionPlanningUpdateRoomByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateRoomByIdHandler) {}

  @Mutation('productionPlanningUpdateRoomById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateRoomByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningRoom> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
