/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationUpdateRulesEngineEntityByIdInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineEntityRepository } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationUpdateRulesEngineEntityByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineEntityRepository) {}

  async main(
    payload: AutomationUpdateRulesEngineEntityByIdInput,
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
