/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineMailbox,
  AutomationUpdateRulesEngineMailboxesInput,
} from '@api/graphql.js';
import { AutomationGetRulesEngineMailboxesService } from '@app/automation/rules-engine-mailbox/application/get/automation-get-rules-engine-mailboxes.service.js';
import { AutomationUpdateRulesEngineMailboxesService } from '@app/automation/rules-engine-mailbox/application/update/automation-update-rules-engine-mailboxes.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineMailboxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: AutomationUpdateRulesEngineMailboxesService,
    private readonly getService: AutomationGetRulesEngineMailboxesService,
  ) {}

  @EmitEvent('automation.rulesEngineMailbox.updated')
  @ApplySchema({ schema: AutomationRulesEngineMailboxFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineMailboxesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
