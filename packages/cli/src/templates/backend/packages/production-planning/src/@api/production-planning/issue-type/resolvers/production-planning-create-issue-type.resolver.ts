/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import {
  ProductionPlanningCreateIssueTypeInput,
  ProductionPlanningIssueType,
} from '@api/graphql.js';
import { ProductionPlanningCreateIssueTypeHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.issueType.create')
export class ProductionPlanningCreateIssueTypeResolver {
  constructor(private readonly handler: ProductionPlanningCreateIssueTypeHandler) {}

  @Mutation('productionPlanningCreateIssueType')
  async main(
    @Args('payload') payload: ProductionPlanningCreateIssueTypeInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningIssueType> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
