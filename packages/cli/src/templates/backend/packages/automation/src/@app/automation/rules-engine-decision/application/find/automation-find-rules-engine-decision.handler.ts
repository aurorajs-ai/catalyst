/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineDecision } from '@api/graphql.js';
import { AutomationFindRulesEngineDecisionService } from '@app/automation/rules-engine-decision/application/find/automation-find-rules-engine-decision.service.js';
import { AutomationRulesEngineDecisionFieldSchema } from '@app/automation/rules-engine-decision/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDecisionHandler {
  constructor(private readonly findService: AutomationFindRulesEngineDecisionService) {}

  @Format(AutomationRulesEngineDecisionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDecision> {
    const rulesEngineDecision = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDecision) {
      throw new NotFoundException(`AutomationRulesEngineDecision not found`);
    }

    return rulesEngineDecision;
  }
}
