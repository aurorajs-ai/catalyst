/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-entity.aurora.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql';
import {
  ToolsDeleteCustomFieldEntityByIdService,
  ToolsFindCustomFieldEntityByIdService,
} from '@app/tools/custom-field-entity';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain';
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
