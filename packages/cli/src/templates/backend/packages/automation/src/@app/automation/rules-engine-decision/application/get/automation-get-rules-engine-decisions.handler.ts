/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineDecision } from '@api/graphql.js';
import { AutomationGetRulesEngineDecisionsService } from '@app/automation/rules-engine-decision/application/get/automation-get-rules-engine-decisions.service.js';
import { AutomationRulesEngineDecisionFieldSchema } from '@app/automation/rules-engine-decision/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineDecisionsHandler {
  constructor(private readonly getService: AutomationGetRulesEngineDecisionsService) {}

  @Format(AutomationRulesEngineDecisionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDecision[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
