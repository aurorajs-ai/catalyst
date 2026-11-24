/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import {
  AutomationRulesEngineOperator,
  AutomationUpdateRulesEngineOperatorByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineOperatorByIdService } from '@app/automation/rules-engine-operator/application/find/automation-find-rules-engine-operator-by-id.service.js';
import { AutomationUpdateRulesEngineOperatorByIdService } from '@app/automation/rules-engine-operator/application/update/automation-update-rules-engine-operator-by-id.service.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineOperatorByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineOperatorByIdService,
    private readonly findByIdService: AutomationFindRulesEngineOperatorByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineOperator.updated')
  @ApplySchema({ schema: AutomationRulesEngineOperatorFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineOperatorByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOperator> {
    const rulesEngineOperator = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineOperator) {
      throw new NotFoundException(
        `AutomationRulesEngineOperator with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineOperator);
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
