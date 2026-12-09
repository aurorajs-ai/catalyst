/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationRulesEngineActionType } from '@api/graphql.js';
import { AutomationGetRulesEngineActionTypesService } from '@app/automation/rules-engine-action-type/application/get/automation-get-rules-engine-action-types.service.js';
import { AutomationRulesEngineActionTypeFieldSchema } from '@app/automation/rules-engine-action-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineActionTypesHandler {
  constructor(private readonly getService: AutomationGetRulesEngineActionTypesService) {}

  @Format(AutomationRulesEngineActionTypeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineActionType[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
