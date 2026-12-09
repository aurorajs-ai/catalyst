/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineAction } from '@api/graphql.js';
import { AutomationFindRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineActionByIdHandler {
  constructor(private readonly findByIdService: AutomationFindRulesEngineActionByIdService) {}

  @Format(AutomationRulesEngineActionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineAction> {
    const rulesEngineAction = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineAction) {
      throw new NotFoundException(`AutomationRulesEngineAction with id: ${id}, not found`);
    }

    return rulesEngineAction;
  }
}
