/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProductionOrderHeader } from '@api/graphql';
import { ProductionPlanningDeleteProductionOrderHeaderByIdHandler } from '@app/production-planning/production-order-header';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderHeader.delete')
export class ProductionPlanningDeleteProductionOrderHeaderByIdResolver {
  constructor(private readonly handler: ProductionPlanningDeleteProductionOrderHeaderByIdHandler) {}

  @Mutation('productionPlanningDeleteProductionOrderHeaderById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
