/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import {
  ProductionPlanningIssueType,
  ProductionPlanningUpdateIssueTypeByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningFindIssueTypeByIdService } from '@app/production-planning/issue-type/application/find/production-planning-find-issue-type-by-id.service.js';
import { ProductionPlanningUpdateIssueTypeByIdService } from '@app/production-planning/issue-type/application/update/production-planning-update-issue-type-by-id.service.js';
import { ProductionPlanningIssueTypeFieldSchema } from '@app/production-planning/issue-type/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateIssueTypeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateIssueTypeByIdService,
    private readonly findByIdService: ProductionPlanningFindIssueTypeByIdService,
  ) {}

  @EmitEvent('productionPlanning.issueType.updated')
  @ApplySchema({ schema: ProductionPlanningIssueTypeFieldSchema, operation: 'update' })
  async main(
    payload: ProductionPlanningUpdateIssueTypeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningIssueType> {
    const issueType = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!issueType) {
      throw new NotFoundException(`ProductionPlanningIssueType with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, issueType);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
