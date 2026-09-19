/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import { ProductionPlanningIssueType } from '@api/graphql.js';
import { ProductionPlanningDeleteIssueTypeByIdService } from '@app/production-planning/issue-type/application/delete/production-planning-delete-issue-type-by-id.service.js';
import { ProductionPlanningFindIssueTypeByIdService } from '@app/production-planning/issue-type/application/find/production-planning-find-issue-type-by-id.service.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteIssueTypeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteIssueTypeByIdService,
    private readonly findByIdService: ProductionPlanningFindIssueTypeByIdService,
  ) {}

  @EmitEvent('productionPlanning.issueType.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return issueType;
  }
}
