/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { AutomationRulesEngineCondition } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineConditionRepository } from '@app/automation/rules-engine-condition/infrastructure/drizzle/automation-drizzle-rules-engine-condition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineConditionsService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineConditionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineCondition[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
