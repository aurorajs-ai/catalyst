/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { AutomationDrizzleRulesEngineDefinitionRepository } from '@app/automation/rules-engine-definition/infrastructure/drizzle/automation-drizzle-rules-engine-definition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationDeleteRulesEngineDefinitionByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDefinitionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const rulesEngineDefinition = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!rulesEngineDefinition)
      throw new NotFoundException('AutomationRulesEngineDefinition not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
