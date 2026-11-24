/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationRulesEngineActionType } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineActionTypeRepository } from '@app/automation/rules-engine-action-type/infrastructure/drizzle/automation-drizzle-rules-engine-action-type.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineActionTypeByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineActionTypeRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineActionType> {
    const rulesEngineActionType = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return rulesEngineActionType;
  }
}
