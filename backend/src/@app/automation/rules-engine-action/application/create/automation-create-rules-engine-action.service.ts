/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationCreateRulesEngineActionInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineActionRepository } from '@app/automation/rules-engine-action/infrastructure/drizzle/automation-drizzle-rules-engine-action.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineActionService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineActionRepository) {}

  async main(
    payload: AutomationCreateRulesEngineActionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
