/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningIssueType } from '@api/graphql.js';
import { ProductionPlanningFindIssueTypeByIdService } from '@app/production-planning/issue-type/application/find/production-planning-find-issue-type-by-id.service.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindIssueTypeByIdHandler {
  constructor(private readonly findByIdService: ProductionPlanningFindIssueTypeByIdService) {}

  @Format(ProductionPlanningIssueTypeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningIssueType> {
    const issueType = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!issueType) {
      throw new NotFoundException(`ProductionPlanningIssueType with id: ${id}, not found`);
    }

    return issueType;
  }
}
