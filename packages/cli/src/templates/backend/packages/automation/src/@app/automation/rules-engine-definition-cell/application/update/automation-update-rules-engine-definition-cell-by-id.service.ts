/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { AutomationUpdateRulesEngineDefinitionCellByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionCellRepository } from '@app/automation/rules-engine-definition-cell/infrastructure/drizzle/automation-drizzle-rules-engine-definition-cell.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineDefinitionCellByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionCellRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineDefinitionCellByIdInput,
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
