/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningIssueType } from '@api/graphql.js';
import { ProductionPlanningGetIssueTypesHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.issueType.get')
export class ProductionPlanningGetIssueTypesResolver {
  constructor(private readonly handler: ProductionPlanningGetIssueTypesHandler) {}

  @Query('productionPlanningGetIssueTypes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningIssueType[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
