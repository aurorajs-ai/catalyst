/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import {
  ToolsCustomFieldGroupEntity,
  ToolsUpdateCustomFieldGroupEntityByIdInput,
} from '@api/graphql';
import {
  ToolsFindCustomFieldGroupEntityByIdService,
  ToolsUpdateCustomFieldGroupEntityByIdService,
} from '@app/tools/custom-field-group-entity';
import { ToolsCustomFieldGroupEntityFieldSchema } from '@app/tools/custom-field-group-entity/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateCustomFieldGroupEntityByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateCustomFieldGroupEntityByIdService,
    private readonly findByIdService: ToolsFindCustomFieldGroupEntityByIdService,
  ) {}

  @EmitEvent('tools.customFieldGroupEntity.updated')
  @ApplySchema(ToolsCustomFieldGroupEntityFieldSchema)
  async main(
    payload: ToolsUpdateCustomFieldGroupEntityByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroupEntity> {
    const customFieldGroupEntity = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!customFieldGroupEntity) {
      throw new NotFoundException(`ToolsCustomFieldGroupEntity with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diff(payload, customFieldGroupEntity);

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
