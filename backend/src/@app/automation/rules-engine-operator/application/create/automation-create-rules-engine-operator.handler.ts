/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import {
  AutomationCreateRulesEngineOperatorInput,
  AutomationRulesEngineOperator,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineOperatorService } from '@app/automation/rules-engine-operator/application/create/automation-create-rules-engine-operator.service.js';
import { AutomationFindRulesEngineOperatorByIdService } from '@app/automation/rules-engine-operator/application/find/automation-find-rules-engine-operator-by-id.service.js';
import { AutomationRulesEngineOperatorFieldSchema } from '@app/automation/rules-engine-operator/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineOperatorHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineOperatorService,
    private readonly findByIdService: AutomationFindRulesEngineOperatorByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineOperator.created')
  @ApplySchema({ schema: AutomationRulesEngineOperatorFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineOperatorInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineOperator> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
