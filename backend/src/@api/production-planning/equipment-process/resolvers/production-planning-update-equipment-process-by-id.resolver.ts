/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import {
  ProductionPlanningEquipmentProcess,
  ProductionPlanningUpdateEquipmentProcessByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateEquipmentProcessByIdHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentProcess.update')
export class ProductionPlanningUpdateEquipmentProcessByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateEquipmentProcessByIdHandler) {}

  @Mutation('productionPlanningUpdateEquipmentProcessById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateEquipmentProcessByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
