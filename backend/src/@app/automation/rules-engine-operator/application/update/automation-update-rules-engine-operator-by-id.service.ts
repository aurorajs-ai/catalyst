/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { AutomationDrizzleRulesEngineOperatorRepository } from '@app/automation/rules-engine-operator/infrastructure/drizzle/automation-drizzle-rules-engine-operator.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { AutomationUpdateRulesEngineOperatorByIdPayload } from '../automation-rules-engine-operator.payload-types.js';

@Injectable()
export class AutomationUpdateRulesEngineOperatorByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineOperatorRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineOperatorByIdPayload,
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
