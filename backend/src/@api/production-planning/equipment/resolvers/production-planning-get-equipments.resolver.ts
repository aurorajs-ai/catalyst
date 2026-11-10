/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
import { ProductionPlanningEquipment } from '@api/graphql.js';
import { ProductionPlanningGetEquipmentsHandler } from '@app/production-planning/equipment/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipment.get')
export class ProductionPlanningGetEquipmentsResolver {
  constructor(private readonly handler: ProductionPlanningGetEquipmentsHandler) {}

  @Query('productionPlanningGetEquipments')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningEquipment[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
