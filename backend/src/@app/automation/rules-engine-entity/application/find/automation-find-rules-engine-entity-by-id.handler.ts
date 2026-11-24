/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationRulesEngineEntity } from '@api/graphql.js';
import { AutomationFindRulesEngineEntityByIdService } from '@app/automation/rules-engine-entity/application/find/automation-find-rules-engine-entity-by-id.service.js';
import { AutomationRulesEngineEntityFieldSchema } from '@app/automation/rules-engine-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineEntityByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineEntityByIdService) {}

  @Format(AutomationRulesEngineEntityFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineEntity> {
    const rulesEngineEntity = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineEntity) {
      throw new NotFoundException(`AutomationRulesEngineEntity with id: ${id}, not found`);
    }

    return rulesEngineEntity;
  }
}
