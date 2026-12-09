/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { AutomationRulesEngineActionType } from '@api/graphql.js';
import { AutomationFindRulesEngineActionTypeByIdService } from '@app/automation/rules-engine-action-type/application/find/automation-find-rules-engine-action-type-by-id.service.js';
import { AutomationRulesEngineActionTypeFieldSchema } from '@app/automation/rules-engine-action-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineActionTypeByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineActionTypeByIdService) {}

  @Format(AutomationRulesEngineActionTypeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineActionType> {
    const rulesEngineActionType = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineActionType) {
      throw new NotFoundException(`AutomationRulesEngineActionType with id: ${id}, not found`);
    }

    return rulesEngineActionType;
  }
}
