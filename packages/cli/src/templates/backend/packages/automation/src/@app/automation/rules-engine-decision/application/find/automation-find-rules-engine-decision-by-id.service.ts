/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineDecision } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDecisionRepository } from '@app/automation/rules-engine-decision/infrastructure/drizzle/automation-drizzle-rules-engine-decision.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDecisionByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDecisionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDecision> {
    const rulesEngineDecision = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return rulesEngineDecision;
  }
}
