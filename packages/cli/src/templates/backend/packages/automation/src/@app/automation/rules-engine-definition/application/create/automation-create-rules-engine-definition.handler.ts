/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import {
  AutomationCreateRulesEngineDefinitionInput,
  AutomationRulesEngineDefinition,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDefinitionService } from '@app/automation/rules-engine-definition/application/create/automation-create-rules-engine-definition.service.js';
import { AutomationFindRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition-by-id.service.js';
import { AutomationRulesEngineDefinitionFieldSchema } from '@app/automation/rules-engine-definition/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDefinitionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDefinitionService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinition.created')
  @ApplySchema({ schema: AutomationRulesEngineDefinitionFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineDefinitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
