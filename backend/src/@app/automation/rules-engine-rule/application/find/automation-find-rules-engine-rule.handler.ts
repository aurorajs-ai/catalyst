/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationFindRulesEngineRuleService } from '@app/automation/rules-engine-rule/application/find/automation-find-rules-engine-rule.service.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineRuleHandler {
  constructor(private readonly findService: AutomationFindRulesEngineRuleService) {}

  @Format(AutomationRulesEngineRuleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineRule> {
    const rulesEngineRule = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!rulesEngineRule) {
      throw new NotFoundException(`AutomationRulesEngineRule not found`);
    }

    return rulesEngineRule;
  }
}
