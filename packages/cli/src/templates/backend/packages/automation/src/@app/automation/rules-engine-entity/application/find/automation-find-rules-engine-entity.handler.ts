/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationRulesEngineEntity } from '@api/graphql.js';
import { AutomationFindRulesEngineEntityService } from '@app/automation/rules-engine-entity/application/find/automation-find-rules-engine-entity.service.js';
import { AutomationRulesEngineEntityFieldSchema } from '@app/automation/rules-engine-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineEntityHandler {
  constructor(private readonly findService: AutomationFindRulesEngineEntityService) {}

  @Format(AutomationRulesEngineEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineEntity> {
    const rulesEngineEntity = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!rulesEngineEntity) {
      throw new NotFoundException(`AutomationRulesEngineEntity not found`);
    }

    return rulesEngineEntity;
  }
}
