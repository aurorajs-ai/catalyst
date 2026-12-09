/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import {
  AutomationRulesEngineDefinitionColumn,
  AutomationUpdateRulesEngineDefinitionColumnByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/find/automation-find-rules-engine-definition-column-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/update/automation-update-rules-engine-definition-column-by-id.service.js';
import { AutomationRulesEngineDefinitionColumnFieldSchema } from '@app/automation/rules-engine-definition-column/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineDefinitionColumnByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineDefinitionColumnByIdService,
    private readonly findByIdService: AutomationFindRulesEngineDefinitionColumnByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineDefinitionColumn.updated')
  @ApplySchema({ schema: AutomationRulesEngineDefinitionColumnFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineDefinitionColumnByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineDefinitionColumn> {
    const rulesEngineDefinitionColumn = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!rulesEngineDefinitionColumn) {
      throw new NotFoundException(
        `AutomationRulesEngineDefinitionColumn with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineDefinitionColumn);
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
