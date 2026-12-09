/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsDeleteCustomFieldEntityByIdService } from '@app/tools/custom-field-entity/application/delete/tools-delete-custom-field-entity-by-id.service.js';
import { ToolsFindCustomFieldEntityByIdService } from '@app/tools/custom-field-entity/application/find/tools-find-custom-field-entity-by-id.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteCustomFieldEntityByIdService,
    private readonly findByIdService: ToolsFindCustomFieldEntityByIdService,
  ) {}

  @EmitEvent('tools.customFieldEntity.deleted')
  @Format(ToolsCustomFieldEntityFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity> {
    const customFieldEntity = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldEntity) {
      throw new NotFoundException(`ToolsCustomFieldEntity with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return customFieldEntity;
  }
}
