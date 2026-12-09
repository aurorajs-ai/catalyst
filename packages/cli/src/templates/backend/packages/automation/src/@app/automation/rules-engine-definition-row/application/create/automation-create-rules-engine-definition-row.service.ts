/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationCreateRulesEngineDefinitionRowInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionRowRepository } from '@app/automation/rules-engine-definition-row/infrastructure/drizzle/automation-drizzle-rules-engine-definition-row.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineDefinitionRowService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionRowRepository) {}

  async main(
    payload: AutomationCreateRulesEngineDefinitionRowInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
