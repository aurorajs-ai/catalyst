/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProvisionProductionOrderHeaderHandler } from '@app/production-planning/production-order-header';
import { Auth } from '@aurora/decorators';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderHeader.update')
export class ProductionPlanningProvisionProductionOrderHeaderResolver {
  constructor(private readonly handler: ProductionPlanningProvisionProductionOrderHeaderHandler) {}

  @Mutation('productionPlanningProvisionProductionOrderHeader')
  async main(@Args('id') id: string): Promise<boolean> {
    return await this.handler.main(id);
  }
}
