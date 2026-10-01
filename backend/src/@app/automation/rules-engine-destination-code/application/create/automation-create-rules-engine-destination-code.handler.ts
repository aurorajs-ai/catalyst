/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeInput,
  AutomationRulesEngineDestinationCode,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineDestinationCodeService } from '@app/automation/rules-engine-destination-code/application/create/automation-create-rules-engine-destination-code.service.js';
import { AutomationFindRulesEngineDestinationCodeByIdService } from '@app/automation/rules-engine-destination-code/application/find/automation-find-rules-engine-destination-code-by-id.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDestinationCodeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDestinationCodeService,
    private readonly findByIdService: AutomationFindRulesEngineDestinationCodeByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCode.created')
  @ApplySchema({ schema: AutomationRulesEngineDestinationCodeFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineDestinationCodeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
