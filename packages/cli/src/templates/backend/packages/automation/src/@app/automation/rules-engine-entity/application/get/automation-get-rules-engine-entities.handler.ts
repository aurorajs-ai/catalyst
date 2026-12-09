/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { AutomationRulesEngineEntity } from '@api/graphql.js';
import { AutomationGetRulesEngineEntitiesService } from '@app/automation/rules-engine-entity/application/get/automation-get-rules-engine-entities.service.js';
import { AutomationRulesEngineEntityFieldSchema } from '@app/automation/rules-engine-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineEntitiesHandler {
  constructor(private readonly getService: AutomationGetRulesEngineEntitiesService) {}

  @Format(AutomationRulesEngineEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineEntity[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
