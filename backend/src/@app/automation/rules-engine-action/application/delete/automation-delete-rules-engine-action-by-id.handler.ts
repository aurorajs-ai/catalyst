/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { AutomationRulesEngineAction } from '@api/graphql.js';
import { AutomationDeleteRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/delete/automation-delete-rules-engine-action-by-id.service.js';
import { AutomationFindRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/find/automation-find-rules-engine-action-by-id.service.js';
import { AutomationRulesEngineActionFieldSchema } from '@app/automation/rules-engine-action/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineActionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineActionByIdService,
    private readonly findByIdService: AutomationFindRulesEngineActionByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineAction.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineAction;
  }
}
