/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { AutomationUpdateRulesEngineConditionByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineConditionRepository } from '@app/automation/rules-engine-condition/infrastructure/drizzle/automation-drizzle-rules-engine-condition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineConditionByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineConditionRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineConditionByIdInput,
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
