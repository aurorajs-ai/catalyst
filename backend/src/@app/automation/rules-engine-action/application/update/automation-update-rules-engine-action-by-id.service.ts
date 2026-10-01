/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import { AutomationUpdateRulesEngineActionByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineActionRepository } from '@app/automation/rules-engine-action/infrastructure/drizzle/automation-drizzle-rules-engine-action.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineActionByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineActionRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineActionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
