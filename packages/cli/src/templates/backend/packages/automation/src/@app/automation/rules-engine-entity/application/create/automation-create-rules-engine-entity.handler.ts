/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import {
  AutomationCreateRulesEngineEntityInput,
  AutomationRulesEngineEntity,
} from '@api/graphql.js';
import { AutomationCreateRulesEngineEntityService } from '@app/automation/rules-engine-entity/application/create/automation-create-rules-engine-entity.service.js';
import { AutomationFindRulesEngineEntityByIdService } from '@app/automation/rules-engine-entity/application/find/automation-find-rules-engine-entity-by-id.service.js';
import { AutomationRulesEngineEntityFieldSchema } from '@app/automation/rules-engine-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class AutomationCreateRulesEngineEntityHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: AutomationCreateRulesEngineEntityService,
    private readonly findByIdService: AutomationFindRulesEngineEntityByIdService,
  ) {}

  @EmitEvent('automation.rulesEngineEntity.created')
  @ApplySchema({ schema: AutomationRulesEngineEntityFieldSchema, operation: 'create' })
  async main(
    payload: AutomationCreateRulesEngineEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationRulesEngineEntity> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
