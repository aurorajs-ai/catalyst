/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import { ProductionPlanningIssueType } from '@api/graphql.js';
import { ProductionPlanningDeleteIssueTypeByIdHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.issueType.delete')
export class ProductionPlanningDeleteIssueTypeByIdResolver {
  constructor(private readonly handler: ProductionPlanningDeleteIssueTypeByIdHandler) {}

  @Mutation('productionPlanningDeleteIssueTypeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningIssueType> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
