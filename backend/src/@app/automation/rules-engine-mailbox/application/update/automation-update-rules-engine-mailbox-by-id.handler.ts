/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import {
  AutomationRulesEngineMailbox,
  AutomationUpdateRulesEngineMailboxByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineMailboxByIdService } from '@app/automation/rules-engine-mailbox/application/find/automation-find-rules-engine-mailbox-by-id.service.js';
import { AutomationUpdateRulesEngineMailboxByIdService } from '@app/automation/rules-engine-mailbox/application/update/automation-update-rules-engine-mailbox-by-id.service.js';
import { AutomationRulesEngineMailboxFieldSchema } from '@app/automation/rules-engine-mailbox/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineMailboxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineMailboxByIdService,
    private readonly findByIdService: AutomationFindRulesEngineMailboxByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineMailbox.updated')
  @ApplySchema({ schema: AutomationRulesEngineMailboxFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineMailboxByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineMailbox> {
    const rulesEngineMailbox = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!rulesEngineMailbox) {
      throw new NotFoundException(`AutomationRulesEngineMailbox with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineMailbox);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
