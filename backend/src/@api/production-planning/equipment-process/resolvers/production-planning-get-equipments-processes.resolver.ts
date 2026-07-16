/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql';
import { ProductionPlanningGetEquipmentsProcessesHandler } from '@app/production-planning/equipment-process';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentProcess.get')
export class ProductionPlanningGetEquipmentsProcessesResolver {
  constructor(private readonly handler: ProductionPlanningGetEquipmentsProcessesHandler) {}

  @Query('productionPlanningGetEquipmentsProcesses')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningEquipmentProcess[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
