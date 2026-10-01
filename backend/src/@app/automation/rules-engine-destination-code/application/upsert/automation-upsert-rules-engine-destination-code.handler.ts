/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationCreateRulesEngineDestinationCodeInput,
  AutomationRulesEngineDestinationCode,
  AutomationUpdateRulesEngineDestinationCodeByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeByIdService } from '@app/automation/rules-engine-destination-code/application/find/automation-find-rules-engine-destination-code-by-id.service.js';
import { AutomationUpsertRulesEngineDestinationCodeService } from '@app/automation/rules-engine-destination-code/application/upsert/automation-upsert-rules-engine-destination-code.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpsertRulesEngineDestinationCodeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: AutomationUpsertRulesEngineDestinationCodeService,
    private readonly findByIdService: AutomationFindRulesEngineDestinationCodeByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCode.upserted')
  @ApplySchema({ schema: AutomationRulesEngineDestinationCodeFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineDestinationCodeByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    await this.upsertService.main(
      payload as AutomationCreateRulesEngineDestinationCodeInput,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
