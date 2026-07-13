/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import {
  ProductionPlanningEquipment,
  ProductionPlanningUpdateEquipmentByIdInput,
} from '@api/graphql';
import { ProductionPlanningUpdateEquipmentByIdHandler } from '@app/production-planning/equipment';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipment.update')
export class ProductionPlanningUpdateEquipmentByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateEquipmentByIdHandler) {}

  @Mutation('productionPlanningUpdateEquipmentById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateEquipmentByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningEquipment> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
