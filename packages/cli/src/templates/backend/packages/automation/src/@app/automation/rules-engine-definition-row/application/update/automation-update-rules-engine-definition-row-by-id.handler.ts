/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import {
  AutomationRulesEngineDefinitionRow,
  AutomationUpdateRulesEngineDefinitionRowByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/find/automation-find-rules-engine-definition-row-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/update/automation-update-rules-engine-definition-row-by-id.service.js';
import { AutomationRulesEngineDefinitionRowFieldSchema } from '@app/automation/rules-engine-definition-row/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineDefinitionRowByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineDefinitionRowByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionRowByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionRow.updated')
  @ApplySchema({ schema: AutomationRulesEngineDefinitionRowFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineDefinitionRowByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionRow> {
    const rulesEngineDefinitionRow = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDefinitionRow) {
      throw new NotFoundException(
        `AutomationRulesEngineDefinitionRow with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineDefinitionRow);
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
