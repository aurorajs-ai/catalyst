/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { AutomationDrizzleRulesEngineDefinitionRowRepository } from '@app/automation/rules-engine-definition-row/infrastructure/drizzle/automation-drizzle-rules-engine-definition-row.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationDeleteRulesEngineDefinitionRowByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionRowRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const rulesEngineDefinitionRow = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!rulesEngineDefinitionRow)
      throw new NotFoundException('AutomationRulesEngineDefinitionRow not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
