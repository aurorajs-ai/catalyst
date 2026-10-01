/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { AutomationRulesEngineDestinationCode } from '@api/graphql.js';
import { AutomationDeleteRulesEngineDestinationCodeByIdService } from '@app/automation/rules-engine-destination-code/application/delete/automation-delete-rules-engine-destination-code-by-id.service.js';
import { AutomationFindRulesEngineDestinationCodeByIdService } from '@app/automation/rules-engine-destination-code/application/find/automation-find-rules-engine-destination-code-by-id.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineDestinationCodeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineDestinationCodeByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDestinationCodeByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCode.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineDestinationCode;
  }
}
