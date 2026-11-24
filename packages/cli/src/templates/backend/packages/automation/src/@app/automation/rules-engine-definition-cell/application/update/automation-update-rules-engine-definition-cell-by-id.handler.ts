/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import {
  AutomationRulesEngineDefinitionCell,
  AutomationUpdateRulesEngineDefinitionCellByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/find/automation-find-rules-engine-definition-cell-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/update/automation-update-rules-engine-definition-cell-by-id.service.js';
import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineDefinitionCellByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineDefinitionCellByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionCellByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionCell.updated')
  @ApplySchema({ schema: AutomationRulesEngineDefinitionCellFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineDefinitionCellByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionCell> {
    const rulesEngineDefinitionCell = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDefinitionCell) {
      throw new NotFoundException(
        `AutomationRulesEngineDefinitionCell with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineDefinitionCell);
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
