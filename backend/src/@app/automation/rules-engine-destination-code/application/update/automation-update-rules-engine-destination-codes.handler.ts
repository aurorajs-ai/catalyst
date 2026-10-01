/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCode,
  AutomationUpdateRulesEngineDestinationCodesInput,
} from '@api/graphql.js';
import { AutomationGetRulesEngineDestinationCodesService } from '@app/automation/rules-engine-destination-code/application/get/automation-get-rules-engine-destination-codes.service.js';
import { AutomationUpdateRulesEngineDestinationCodesService } from '@app/automation/rules-engine-destination-code/application/update/automation-update-rules-engine-destination-codes.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineDestinationCodesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: AutomationUpdateRulesEngineDestinationCodesService,
    private readonly getService: AutomationGetRulesEngineDestinationCodesService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCode.updated')
  @ApplySchema({ schema: AutomationRulesEngineDestinationCodeFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineDestinationCodesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
