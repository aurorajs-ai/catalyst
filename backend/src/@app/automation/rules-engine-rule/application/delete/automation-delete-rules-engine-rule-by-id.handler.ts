/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import { AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationDeleteRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/delete/automation-delete-rules-engine-rule-by-id.service.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/find/automation-find-rules-engine-rule-by-id.service.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineRuleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineRuleByIdService,
    private readonly findByIdService: AutomationFindRulesEngineRuleByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineRule.deleted')
  @Format(AutomationRulesEngineRuleFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineRule> {
    const rulesEngineRule = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineRule) {
      throw new NotFoundException(`AutomationRulesEngineRule with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineRule;
  }
}
