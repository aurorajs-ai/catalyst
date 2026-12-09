/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { AutomationRulesEngineCondition } from '@api/graphql.js';
import { AutomationDeleteRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/delete/automation-delete-rules-engine-condition-by-id.service.js';
import { AutomationFindRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/find/automation-find-rules-engine-condition-by-id.service.js';
import { AutomationRulesEngineConditionFieldSchema } from '@app/automation/rules-engine-condition/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineConditionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineConditionByIdService,
    private readonly findByIdService: AutomationFindRulesEngineConditionByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineCondition.deleted')
  @Format(AutomationRulesEngineConditionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineCondition> {
    const rulesEngineCondition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineCondition) {
      throw new NotFoundException(`AutomationRulesEngineCondition with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineCondition;
  }
}
