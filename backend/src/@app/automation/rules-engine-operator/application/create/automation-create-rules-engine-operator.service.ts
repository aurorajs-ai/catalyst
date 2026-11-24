/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationDrizzleRulesEngineOperatorRepository } from '@app/automation/rules-engine-operator/infrastructure/drizzle/automation-drizzle-rules-engine-operator.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { AutomationCreateRulesEngineOperatorPayload } from '../automation-rules-engine-operator.payload-types.js';

@Injectable()
export class AutomationCreateRulesEngineOperatorService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineOperatorRepository) {}

  async main(
    payload: AutomationCreateRulesEngineOperatorPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
