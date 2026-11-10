/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateProcessesHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.process.get')
export class ProductionPlanningPaginateProcessesResolver {
  constructor(private readonly handler: ProductionPlanningPaginateProcessesHandler) {}

  @Query('productionPlanningPaginateProcesses')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
