/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntity } from '@api/graphql';
import {
  ToolsDeleteCustomFieldGroupEntityByIdService,
  ToolsFindCustomFieldGroupEntityByIdService,
} from '@app/tools/custom-field-group-entity';
import { ToolsCustomFieldGroupEntityFieldSchema } from '@app/tools/custom-field-group-entity/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldGroupEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteCustomFieldGroupEntityByIdService,
    private readonly findByIdService: ToolsFindCustomFieldGroupEntityByIdService,
  ) {}

  @EmitEvent('tools.customFieldGroupEntity.deleted')
  @Format(ToolsCustomFieldGroupEntityFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroupEntity> {
    const customFieldGroupEntity = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customFieldGroupEntity) {
      throw new NotFoundException(`ToolsCustomFieldGroupEntity with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return customFieldGroupEntity;
  }
}
