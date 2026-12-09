/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationDrizzleRulesEngineActionTypeRepository } from '@app/automation/rules-engine-action-type/infrastructure/drizzle/automation-drizzle-rules-engine-action-type.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { AutomationCreateRulesEngineActionTypePayload } from '../automation-rules-engine-action-type.payload-types.js';

@Injectable()
export class AutomationCreateRulesEngineActionTypeService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineActionTypeRepository) {}

  async main(
    payload: AutomationCreateRulesEngineActionTypePayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
