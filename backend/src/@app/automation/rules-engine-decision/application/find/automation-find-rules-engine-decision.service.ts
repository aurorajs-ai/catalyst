/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationRulesEngineDecision } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDecisionRepository } from '@app/automation/rules-engine-decision/infrastructure/drizzle/automation-drizzle-rules-engine-decision.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDecisionService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDecisionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDecision> {
    const rulesEngineDecision = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rulesEngineDecision;
  }
}
