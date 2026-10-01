/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import {
  AutomationRulesEngineAction,
  AutomationUpdateRulesEngineActionByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationUpdateRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/update/automation-update-rules-engine-action-by-id.service.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineActionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineActionByIdService,
    private readonly findByIdService: AutomationFindRulesEngineActionByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineAction.updated')
  @ApplySchema({ schema: AutomationRulesEngineActionFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineActionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineAction> {
    const rulesEngineAction = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!rulesEngineAction) {
      throw new NotFoundException(`AutomationRulesEngineAction with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineAction);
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
