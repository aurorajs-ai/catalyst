/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import {
  ProductionPlanningEquipmentFormat,
  ProductionPlanningUpdateEquipmentFormatByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateEquipmentFormatByIdHandler } from '@app/production-planning/equipment-format/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentFormat.update')
export class ProductionPlanningUpdateEquipmentFormatByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateEquipmentFormatByIdHandler) {}

  @Mutation('productionPlanningUpdateEquipmentFormatById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateEquipmentFormatByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
