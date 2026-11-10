/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
import {
  ProductionPlanningCreateEquipmentInput,
  ProductionPlanningEquipment,
} from '@api/graphql.js';
import { ProductionPlanningCreateEquipmentHandler } from '@app/production-planning/equipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipment.create')
export class ProductionPlanningCreateEquipmentResolver {
  constructor(private readonly handler: ProductionPlanningCreateEquipmentHandler) {}

  @Mutation('productionPlanningCreateEquipment')
  async main(
    @Args('payload') payload: ProductionPlanningCreateEquipmentInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningEquipment> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
