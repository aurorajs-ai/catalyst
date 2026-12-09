/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationCreateRulesEngineDefinitionInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionRepository } from '@app/automation/rules-engine-definition/infrastructure/drizzle/automation-drizzle-rules-engine-definition.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineDefinitionService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionRepository) {}

  async main(
    payload: AutomationCreateRulesEngineDefinitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
