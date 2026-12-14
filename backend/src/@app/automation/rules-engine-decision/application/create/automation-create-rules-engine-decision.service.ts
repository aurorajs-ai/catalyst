/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { AutomationCreateRulesEngineDecisionInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineDecisionRepository } from '@app/automation/rules-engine-decision/infrastructure/drizzle/automation-drizzle-rules-engine-decision.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineDecisionService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineDecisionRepository) {}

  async main(
    payload: AutomationCreateRulesEngineDecisionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
