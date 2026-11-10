/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql.js';
import { ProductionPlanningGetEquipmentsProcessesHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
