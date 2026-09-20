/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql.js';
import { ProductionPlanningFindEquipmentProcessHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentProcess.get')
export class ProductionPlanningFindEquipmentProcessResolver {
  constructor(private readonly handler: ProductionPlanningFindEquipmentProcessHandler) {}

  @Query('productionPlanningFindEquipmentProcess')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningEquipmentProcess> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
