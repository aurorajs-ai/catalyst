/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationDrizzleRulesEngineFieldRepository } from '@app/automation/rules-engine-field/infrastructure/drizzle/automation-drizzle-rules-engine-field.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { AutomationCreateRulesEngineFieldPayload } from '../automation-rules-engine-field.payload-types.js';

@Injectable()
export class AutomationCreateRulesEngineFieldService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineFieldRepository) {}

  async main(
    payload: AutomationCreateRulesEngineFieldPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
