/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCodeMailbox,
  AutomationUpdateRulesEngineDestinationCodeMailboxesInput,
} from '@api/graphql.js';
import { AutomationGetRulesEngineDestinationCodeMailboxesService } from '@app/automation/rules-engine-destination-code-mailbox/application/get/automation-get-rules-engine-destination-code-mailboxes.service.js';
import { AutomationUpdateRulesEngineDestinationCodeMailboxesService } from '@app/automation/rules-engine-destination-code-mailbox/application/update/automation-update-rules-engine-destination-code-mailboxes.service.js';
import { AutomationRulesEngineDestinationCodeMailboxFieldSchema } from '@app/automation/rules-engine-destination-code-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineDestinationCodeMailboxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: AutomationUpdateRulesEngineDestinationCodeMailboxesService,
    private readonly getService: AutomationGetRulesEngineDestinationCodeMailboxesService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCodeMailbox.updated')
  @ApplySchema({
    schema: AutomationRulesEngineDestinationCodeMailboxFieldSchema,
    operation: 'update',
  })
  async main(
    payload: AutomationUpdateRulesEngineDestinationCodeMailboxesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCodeMailbox[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
