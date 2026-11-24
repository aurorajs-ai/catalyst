/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import {
  AutomationRulesEngineRule,
  AutomationUpdateRulesEngineRuleByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/find/automation-find-rules-engine-rule-by-id.service.js';
import { AutomationUpdateRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/update/automation-update-rules-engine-rule-by-id.service.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineRuleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineRuleByIdService,
    private readonly findByIdService: AutomationFindRulesEngineRuleByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineRule.updated')
  @ApplySchema({ schema: AutomationRulesEngineRuleFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineRuleByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineRule> {
    const rulesEngineRule = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!rulesEngineRule) {
      throw new NotFoundException(`AutomationRulesEngineRule with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineRule);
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
