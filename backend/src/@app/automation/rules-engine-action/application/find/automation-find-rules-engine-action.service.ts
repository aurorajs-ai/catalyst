/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineAction } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineActionRepository } from '@app/automation/rules-engine-action/infrastructure/drizzle/automation-drizzle-rules-engine-action.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineActionService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineActionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineAction> {
    const rulesEngineAction = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rulesEngineAction;
  }
}
