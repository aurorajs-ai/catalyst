/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action-type.aurora.yaml
 */
import { AutomationUpdateRulesEngineActionTypeByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineActionTypeRepository } from '@app/automation/rules-engine-action-type/infrastructure/drizzle/automation-drizzle-rules-engine-action-type.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineActionTypeByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineActionTypeRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineActionTypeByIdInput,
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
