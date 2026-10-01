/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationCreateRulesEngineDestinationCodeInput } from '@api/graphql.js';
import { AutomationCreateRulesEngineDestinationCodesService } from '@app/automation/rules-engine-destination-code/application/create/automation-create-rules-engine-destination-codes.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineDestinationCodesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineDestinationCodesService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCode.created', { returnInputPayload: true })
  @ApplySchema({ schema: AutomationRulesEngineDestinationCodeFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineDestinationCodeInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
