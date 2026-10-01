/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDestinationCodesService } from '@app/automation/rules-engine-destination-code/application/delete/automation-delete-rules-engine-destination-codes.service.js';
import { AutomationGetRulesEngineDestinationCodesService } from '@app/automation/rules-engine-destination-code/application/get/automation-get-rules-engine-destination-codes.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDestinationCodesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: AutomationDeleteRulesEngineDestinationCodesService,
    private readonly getService: AutomationGetRulesEngineDestinationCodesService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCode.deleted')
  @Format(AutomationRulesEngineDestinationCodeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode[]> {
    const rulesEngineDestinationCodes = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return rulesEngineDestinationCodes;
  }
}
