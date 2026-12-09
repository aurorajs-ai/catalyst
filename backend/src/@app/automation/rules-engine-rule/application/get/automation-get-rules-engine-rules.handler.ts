/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationRulesEngineRule } from '@api/graphql.js';
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/application/get/automation-get-rules-engine-rules.service.js';
import { AutomationRulesEngineRuleFieldSchema } from '@app/automation/rules-engine-rule/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineRulesHandler {
  constructor(private readonly getService: AutomationGetRulesEngineRulesService) {}

  @Format(AutomationRulesEngineRuleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineRule[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
