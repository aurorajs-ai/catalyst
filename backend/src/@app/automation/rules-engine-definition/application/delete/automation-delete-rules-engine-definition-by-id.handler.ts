/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-definition.aurora.yaml
 */
import { AutomationRulesEngineDefinition } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.service.js';
import { AutomationFindRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition-by-id.service.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDefinitionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineDefinitionByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinition.deleted')
  @Format(AutomationRulesEngineDefinitionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinition> {
    const rulesEngineDefinition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineDefinition) {
      throw new NotFoundException(`AutomationRulesEngineDefinition with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineDefinition;
  }
}
