/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationDrizzleRulesEngineActionTypeRepository } from '@app/automation/rules-engine-action-type/infrastructure/drizzle/automation-drizzle-rules-engine-action-type.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { AutomationUpdateRulesEngineActionTypeByIdPayload } from '../automation-rules-engine-action-type.payload-types.js';

@Injectable()
export class AutomationUpdateRulesEngineActionTypeByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineActionTypeRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineActionTypeByIdPayload,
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
