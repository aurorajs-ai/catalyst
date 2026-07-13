/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql';
import { ProductionPlanningGetProcessesHandler } from '@app/production-planning/process';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.process.get')
export class ProductionPlanningGetProcessesResolver {
  constructor(private readonly handler: ProductionPlanningGetProcessesHandler) {}

  @Query('productionPlanningGetProcesses')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProcess[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
