/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { AutomationDrizzleRulesEngineFieldRepository } from '@app/automation/rules-engine-field/infrastructure/drizzle/automation-drizzle-rules-engine-field.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { AutomationUpdateRulesEngineFieldByIdPayload } from '../automation-rules-engine-field.payload-types.js';

@Injectable()
export class AutomationUpdateRulesEngineFieldByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineFieldRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineFieldByIdPayload,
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
