/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeService } from '@app/automation/rules-engine-destination-code/application/find/automation-find-rules-engine-destination-code.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDestinationCodeHandler {
  constructor(private readonly findService: AutomationFindRulesEngineDestinationCodeService) {}

  @Format(AutomationRulesEngineDestinationCodeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    const rulesEngineDestinationCode = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDestinationCode) {
      throw new NotFoundException(`AutomationRulesEngineDestinationCode not found`);
    }

    return rulesEngineDestinationCode;
  }
}
