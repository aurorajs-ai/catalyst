/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationCreateRulesEngineDefinitionCellInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionCellRepository } from '@app/automation/rules-engine-definition-cell/infrastructure/drizzle/automation-drizzle-rules-engine-definition-cell.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineDefinitionCellService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionCellRepository) {}

  async main(
    payload: AutomationCreateRulesEngineDefinitionCellInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
