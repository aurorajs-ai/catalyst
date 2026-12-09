/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import {
  AutomationRulesEngineEntity,
  AutomationUpdateRulesEngineEntityByIdInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineEntityByIdService } from '@app/automation/rules-engine-entity/application/find/automation-find-rules-engine-entity-by-id.service.js';
import { AutomationUpdateRulesEngineEntityByIdService } from '@app/automation/rules-engine-entity/application/update/automation-update-rules-engine-entity-by-id.service.js';
import { AutomationRulesEngineEntityFieldSchema } from '@app/automation/rules-engine-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationUpdateRulesEngineEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: AutomationUpdateRulesEngineEntityByIdService,
    private readonly findByIdService: AutomationFindRulesEngineEntityByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineEntity.updated')
  @ApplySchema({ schema: AutomationRulesEngineEntityFieldSchema, operation: 'update' })
  async main(
    payload: AutomationUpdateRulesEngineEntityByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineEntity> {
    const rulesEngineEntity = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!rulesEngineEntity) {
      throw new NotFoundException(`AutomationRulesEngineEntity with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, rulesEngineEntity);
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
