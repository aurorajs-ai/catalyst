/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { ProductionPlanningIssueType } from '@api/graphql.js';
import { ProductionPlanningFindIssueTypeByIdHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.issueType.get')
export class ProductionPlanningFindIssueTypeByIdResolver {
  constructor(private readonly handler: ProductionPlanningFindIssueTypeByIdHandler) {}

  @Query('productionPlanningFindIssueTypeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningIssueType> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
