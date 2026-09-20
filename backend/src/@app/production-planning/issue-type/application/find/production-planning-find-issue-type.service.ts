/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningIssueType } from '@api/graphql.js';
import { ProductionPlanningDrizzleIssueTypeRepository } from '@app/production-planning/issue-type/infrastructure/drizzle/production-planning-drizzle-issue-type.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindIssueTypeService {
  constructor(private readonly repository: ProductionPlanningDrizzleIssueTypeRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningIssueType> {
    const issueType = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return issueType;
  }
}
