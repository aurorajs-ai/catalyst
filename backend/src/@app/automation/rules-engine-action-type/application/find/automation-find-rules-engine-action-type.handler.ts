/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationRulesEngineActionType } from '@api/graphql.js';
import { AutomationFindRulesEngineActionTypeService } from '@app/automation/rules-engine-action-type/application/find/automation-find-rules-engine-action-type.service.js';
import { AutomationRulesEngineActionTypeFieldSchema } from '@app/automation/rules-engine-action-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineActionTypeHandler {
  constructor(private readonly findService: AutomationFindRulesEngineActionTypeService) {}

  @Format(AutomationRulesEngineActionTypeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineActionType> {
    const rulesEngineActionType = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineActionType) {
      throw new NotFoundException(`AutomationRulesEngineActionType not found`);
    }

    return rulesEngineActionType;
  }
}
