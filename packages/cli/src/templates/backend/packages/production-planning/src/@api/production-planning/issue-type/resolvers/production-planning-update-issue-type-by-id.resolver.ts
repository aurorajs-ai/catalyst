/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.module.yaml
 */
import {
  ProductionPlanningIssueType,
  ProductionPlanningUpdateIssueTypeByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateIssueTypeByIdHandler } from '@app/production-planning/issue-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.issueType.update')
export class ProductionPlanningUpdateIssueTypeByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateIssueTypeByIdHandler) {}

  @Mutation('productionPlanningUpdateIssueTypeById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateIssueTypeByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningIssueType> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
