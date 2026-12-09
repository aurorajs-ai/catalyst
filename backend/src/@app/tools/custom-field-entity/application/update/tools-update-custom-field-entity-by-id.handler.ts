/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity, ToolsUpdateCustomFieldEntityByIdInput } from '@api/graphql.js';
import { ToolsFindCustomFieldEntityByIdService } from '@app/tools/custom-field-entity/application/find/tools-find-custom-field-entity-by-id.service.js';
import { ToolsUpdateCustomFieldEntityByIdService } from '@app/tools/custom-field-entity/application/update/tools-update-custom-field-entity-by-id.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldEntityByIdService,
    private readonly findByIdService: ToolsFindCustomFieldEntityByIdService,
  ) {}

  @EmitEvent('tools.customFieldEntity.updated')
  @ApplySchema({ schema: ToolsCustomFieldEntityFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateCustomFieldEntityByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity> {
    const customFieldEntity = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!customFieldEntity) {
      throw new NotFoundException(`ToolsCustomFieldEntity with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, customFieldEntity);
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
