/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentFormatInput,
  ProductionPlanningEquipmentFormat,
} from '@api/graphql';
import { ProductionPlanningCreateEquipmentFormatHandler } from '@app/production-planning/equipment-format';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentFormat.create')
export class ProductionPlanningCreateEquipmentFormatResolver {
  constructor(private readonly handler: ProductionPlanningCreateEquipmentFormatHandler) {}

  @Mutation('productionPlanningCreateEquipmentFormat')
  async main(
    @Args('payload') payload: ProductionPlanningCreateEquipmentFormatInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
