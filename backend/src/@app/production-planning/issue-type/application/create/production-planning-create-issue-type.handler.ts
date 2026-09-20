/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import {
  ProductionPlanningCreateIssueTypeInput,
  ProductionPlanningIssueType,
} from '@api/graphql.js';
import { ProductionPlanningCreateIssueTypeService } from '@app/production-planning/issue-type/application/create/production-planning-create-issue-type.service.js';
import { ProductionPlanningFindIssueTypeByIdService } from '@app/production-planning/issue-type/application/find/production-planning-find-issue-type-by-id.service.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateIssueTypeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateIssueTypeService,
    private readonly findByIdService: ProductionPlanningFindIssueTypeByIdService,
  ) {}

  @EmitEvent('productionPlanning.issueType.created')
  @ApplySchema({ schema: ProductionPlanningIssueTypeFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateIssueTypeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningIssueType> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
