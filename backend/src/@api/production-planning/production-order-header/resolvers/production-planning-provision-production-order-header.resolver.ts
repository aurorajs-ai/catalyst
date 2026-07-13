/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProvisionProductionOrderHeaderHandler } from '@app/production-planning/production-order-header';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderHeader.update')
export class ProductionPlanningProvisionProductionOrderHeaderResolver {
  constructor(private readonly handler: ProductionPlanningProvisionProductionOrderHeaderHandler) {}

  @Mutation('productionPlanningProvisionProductionOrderHeader')
  async main(
    @Args('id') id: string,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(id, { timezone, repositoryOptions: { auditing } });
  }
}
