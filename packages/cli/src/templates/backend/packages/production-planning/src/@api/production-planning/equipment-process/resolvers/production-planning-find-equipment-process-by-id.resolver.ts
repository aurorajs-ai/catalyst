/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql.js';
import { ProductionPlanningFindEquipmentProcessByIdHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentProcess.get')
export class ProductionPlanningFindEquipmentProcessByIdResolver {
  constructor(private readonly handler: ProductionPlanningFindEquipmentProcessByIdHandler) {}

  @Query('productionPlanningFindEquipmentProcessById')
  async main(
    @Args('equipmentId') equipmentId: string,
    @Args('processId') processId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningEquipmentProcess> {
    return await this.handler.main(equipmentId, processId, constraint, {
      timezone,
    });
  }
}
