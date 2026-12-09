/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { AutomationDrizzleRulesEngineRuleRepository } from '@app/automation/rules-engine-rule/infrastructure/drizzle/automation-drizzle-rules-engine-rule.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationDeleteRulesEngineRuleByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineRuleRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const rulesEngineRule = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(rulesEngineRule.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
