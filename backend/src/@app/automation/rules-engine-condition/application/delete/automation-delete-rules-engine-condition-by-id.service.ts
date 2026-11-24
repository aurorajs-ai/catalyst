/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationDrizzleRulesEngineConditionRepository } from '@app/automation/rules-engine-condition/infrastructure/drizzle/automation-drizzle-rules-engine-condition.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDeleteRulesEngineConditionByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineConditionRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const rulesEngineCondition = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(rulesEngineCondition.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
