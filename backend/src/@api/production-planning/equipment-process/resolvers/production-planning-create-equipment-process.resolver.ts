/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import {
  ProductionPlanningCreateEquipmentProcessInput,
  ProductionPlanningEquipmentProcess,
} from '@api/graphql.js';
import { ProductionPlanningCreateEquipmentProcessHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentProcess.create')
export class ProductionPlanningCreateEquipmentProcessResolver {
  constructor(private readonly handler: ProductionPlanningCreateEquipmentProcessHandler) {}

  @Mutation('productionPlanningCreateEquipmentProcess')
  async main(
    @Args('payload') payload: ProductionPlanningCreateEquipmentProcessInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
