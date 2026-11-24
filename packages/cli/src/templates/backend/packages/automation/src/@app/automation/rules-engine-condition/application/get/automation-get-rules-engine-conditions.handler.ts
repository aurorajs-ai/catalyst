/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationRulesEngineCondition } from '@api/graphql.js';
import { AutomationGetRulesEngineConditionsService } from '@app/automation/rules-engine-condition/application/get/automation-get-rules-engine-conditions.service.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineConditionsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineConditionsService) {}

  @Format(AutomationRulesEngineConditionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineCondition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
