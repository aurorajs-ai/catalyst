/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql';
import { ProductionPlanningDeleteEquipmentFormatByIdHandler } from '@app/production-planning/equipment-format';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.equipmentFormat.delete')
export class ProductionPlanningDeleteEquipmentFormatByIdResolver {
  constructor(private readonly handler: ProductionPlanningDeleteEquipmentFormatByIdHandler) {}

  @Mutation('productionPlanningDeleteEquipmentFormatById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
