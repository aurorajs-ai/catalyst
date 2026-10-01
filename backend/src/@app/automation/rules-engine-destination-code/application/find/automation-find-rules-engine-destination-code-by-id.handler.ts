/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeByIdService } from '@app/automation/rules-engine-destination-code/application/find/automation-find-rules-engine-destination-code-by-id.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindRulesEngineDestinationCodeByIdHandler {
  constructor(
    private readonly findByIdService: AutomationFindRulesEngineDestinationCodeByIdService,
  ) {}

  @Format(AutomationRulesEngineDestinationCodeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    const rulesEngineDestinationCode = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineDestinationCode) {
      throw new NotFoundException(`AutomationRulesEngineDestinationCode with id: ${id}, not found`);
    }

    return rulesEngineDestinationCode;
  }
}
