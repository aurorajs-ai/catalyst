/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationUpdateRulesEngineDefinitionRowByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDefinitionRowRepository } from '@app/automation/rules-engine-definition-row/infrastructure/drizzle/automation-drizzle-rules-engine-definition-row.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineDefinitionRowByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionRowRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineDefinitionRowByIdInput,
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
