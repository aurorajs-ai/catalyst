/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql';
import { ProductionPlanningFindEquipmentFormatByIdHandler } from '@app/production-planning/equipment-format';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentFormat.get')
export class ProductionPlanningFindEquipmentFormatByIdResolver {
  constructor(private readonly handler: ProductionPlanningFindEquipmentFormatByIdHandler) {}

  @Query('productionPlanningFindEquipmentFormatById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningEquipmentFormat> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
