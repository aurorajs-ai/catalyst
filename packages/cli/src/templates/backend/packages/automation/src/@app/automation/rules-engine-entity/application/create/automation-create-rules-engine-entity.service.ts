/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationCreateRulesEngineEntityInput } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineEntityRepository } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateRulesEngineEntityService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineEntityRepository) {}

  async main(
    payload: AutomationCreateRulesEngineEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
