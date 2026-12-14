/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineDecision } from '@api/graphql.js';
import { AutomationFindRulesEngineDecisionByIdService } from '@app/automation/rules-engine-decision/application/find/automation-find-rules-engine-decision-by-id.service.js';
import { AutomationRulesEngineDecisionFieldSchema } from '@app/automation/rules-engine-decision/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDecisionByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineDecisionByIdService) {}

  @Format(AutomationRulesEngineDecisionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDecision> {
    const rulesEngineDecision = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineDecision) {
      throw new NotFoundException(`AutomationRulesEngineDecision with id: ${id}, not found`);
    }

    return rulesEngineDecision;
  }
}
