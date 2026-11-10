/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateIssueTypesHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.issueType.get')
export class ProductionPlanningPaginateIssueTypesResolver {
  constructor(private readonly handler: ProductionPlanningPaginateIssueTypesHandler) {}

  @Query('productionPlanningPaginateIssueTypes')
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
