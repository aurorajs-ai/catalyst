/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationFindRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/find/automation-find-rules-engine-rule-by-id.service.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineRuleByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineRuleByIdService) {}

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

    return rulesEngineRule;
  }
}
