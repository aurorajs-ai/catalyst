/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { AutomationDrizzleRulesEngineDefinitionColumnRepository } from '@app/automation/rules-engine-definition-column/infrastructure/drizzle/automation-drizzle-rules-engine-definition-column.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationDeleteRulesEngineDefinitionColumnByIdService {
  constructor(
    private readonly repository: AutomationDrizzleRulesEngineDefinitionColumnRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const rulesEngineDefinitionColumn = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!rulesEngineDefinitionColumn)
      throw new NotFoundException('AutomationRulesEngineDefinitionColumn not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
