/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import {
  AutomationRulesEngineDestinationCode,
  AutomationUpdateRulesEngineDestinationCodeByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineDestinationCodeByIdService } from '@app/automation/rules-engine-destination-code/application/find/automation-find-rules-engine-destination-code-by-id.service.js';
import { AutomationUpdateRulesEngineDestinationCodeByIdService } from '@app/automation/rules-engine-destination-code/application/update/automation-update-rules-engine-destination-code-by-id.service.js';
import { AutomationRulesEngineDestinationCodeFieldSchema } from '@app/automation/rules-engine-destination-code/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineDestinationCodeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineDestinationCodeByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDestinationCodeByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDestinationCode.updated')
  @ApplySchema({ schema: AutomationRulesEngineDestinationCodeFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineDestinationCodeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDestinationCode> {
    const rulesEngineDestinationCode = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDestinationCode) {
      throw new NotFoundException(
        `AutomationRulesEngineDestinationCode with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineDestinationCode);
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
