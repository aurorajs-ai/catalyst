/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningIssueType } from '@api/graphql.js';
import { ProductionPlanningGetIssueTypesService } from '@app/production-planning/issue-type/application/get/production-planning-get-issue-types.service.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetIssueTypesHandler {
  constructor(private readonly getService: ProductionPlanningGetIssueTypesService) {}

  @Format(ProductionPlanningIssueTypeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningIssueType[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
