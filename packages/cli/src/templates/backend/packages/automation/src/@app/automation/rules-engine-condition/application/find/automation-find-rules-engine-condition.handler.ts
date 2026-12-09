/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationRulesEngineCondition } from '@api/graphql.js';
import { AutomationFindRulesEngineConditionService } from '@app/automation/rules-engine-condition/application/find/automation-find-rules-engine-condition.service.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineConditionHandler {
  constructor(private readonly findService: AutomationFindRulesEngineConditionService) {}

  @Format(AutomationRulesEngineConditionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineCondition> {
    const rulesEngineCondition = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineCondition) {
      throw new NotFoundException(`AutomationRulesEngineCondition not found`);
    }

    return rulesEngineCondition;
  }
}
