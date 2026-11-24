/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationRulesEngineEntity } from '@api/graphql.js';
import { AutomationDrizzleRulesEngineEntityRepository } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineEntityByIdService {
  constructor(private readonly repository: AutomationDrizzleRulesEngineEntityRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineEntity> {
    const rulesEngineEntity = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return rulesEngineEntity;
  }
}
