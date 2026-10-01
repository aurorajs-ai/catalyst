/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { AutomationRulesEngineMailbox } from '@api/graphql.js';
import { AutomationDeleteRulesEngineMailboxByIdService } from '@app/automation/rules-engine-mailbox/application/delete/automation-delete-rules-engine-mailbox-by-id.service.js';
import { AutomationFindRulesEngineMailboxByIdService } from '@app/automation/rules-engine-mailbox/application/find/automation-find-rules-engine-mailbox-by-id.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationDeleteRulesEngineMailboxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: AutomationDeleteRulesEngineMailboxByIdService,
    private readonly findByIdService: AutomationFindRulesEngineMailboxByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineMailbox.deleted')
  @Format(AutomationRulesEngineMailboxFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    const rulesEngineMailbox = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!rulesEngineMailbox) {
      throw new NotFoundException(`AutomationRulesEngineMailbox with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return rulesEngineMailbox;
  }
}
