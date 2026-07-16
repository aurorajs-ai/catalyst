/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql';
import { ProductionPlanningFindEquipmentProcessHandler } from '@app/production-planning/equipment-process';
import { Auth } from '@aurora/decorators';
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
