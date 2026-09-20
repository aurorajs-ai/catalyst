/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningIssueType } from '@api/graphql.js';
import { ProductionPlanningFindIssueTypeService } from '@app/production-planning/issue-type/application/find/production-planning-find-issue-type.service.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindIssueTypeHandler {
  constructor(private readonly findService: ProductionPlanningFindIssueTypeService) {}

  @Format(ProductionPlanningIssueTypeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningIssueType> {
    const issueType = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!issueType) {
      throw new NotFoundException(`ProductionPlanningIssueType not found`);
    }

    return issueType;
  }
}
