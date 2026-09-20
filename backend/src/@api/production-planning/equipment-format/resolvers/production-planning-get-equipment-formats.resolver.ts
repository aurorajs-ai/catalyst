/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql.js';
import { ProductionPlanningGetEquipmentFormatsHandler } from '@app/production-planning/equipment-format/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentFormat.get')
export class ProductionPlanningGetEquipmentFormatsResolver {
  constructor(private readonly handler: ProductionPlanningGetEquipmentFormatsHandler) {}

  @Query('productionPlanningGetEquipmentFormats')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningEquipmentFormat[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
