/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationRulesEngineOperator } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineOperatorRepository } from '@app/automation/rules-engine-operator/infrastructure/drizzle/automation-drizzle-rules-engine-operator.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineOperatorService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineOperatorRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOperator> {
    const rulesEngineOperator = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rulesEngineOperator;
  }
}
