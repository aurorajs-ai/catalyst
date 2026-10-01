/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationGetRulesEngineDestinationCodesService } from '@app/automation/rules-engine-destination-code/application/get/automation-get-rules-engine-destination-codes.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetRulesEngineDestinationCodesHandler {
  constructor(private readonly getService: AutomationGetRulesEngineDestinationCodesService) {}

  @Format(AutomationRulesEngineDestinationCodeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
