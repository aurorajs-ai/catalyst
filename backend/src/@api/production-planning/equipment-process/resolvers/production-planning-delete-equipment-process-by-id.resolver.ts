/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql.js';
import { ProductionPlanningDeleteEquipmentProcessByIdHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentProcess.delete')
export class ProductionPlanningDeleteEquipmentProcessByIdResolver {
  constructor(private readonly handler: ProductionPlanningDeleteEquipmentProcessByIdHandler) {}

  @Mutation('productionPlanningDeleteEquipmentProcessById')
  async main(
    @Args('equipmentId') equipmentId: string,
    @Args('processId') processId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    return await this.handler.main(equipmentId, processId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
