/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationCreateRulesEngineDefinitionColumnInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionColumnRepository } from '@app/automation/rules-engine-definition-column/infrastructure/drizzle/automation-drizzle-rules-engine-definition-column.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineDefinitionColumnService {
  constructor(
    private readonly repository: AutomationDrizzleRulesEngineDefinitionColumnRepository,
  ) {}

  async main(
    payload: AutomationCreateRulesEngineDefinitionColumnInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
