/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupEntityInput, ToolsCustomFieldGroupEntity } from '@api/graphql';
import {
  ToolsCreateCustomFieldGroupEntityService,
  ToolsFindCustomFieldGroupEntityByIdService,
} from '@app/tools/custom-field-group-entity';
import { ToolsCustomFieldGroupEntityFieldSchema } from '@app/tools/custom-field-group-entity/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldGroupEntityHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldGroupEntityService,
    private readonly findByIdService: ToolsFindCustomFieldGroupEntityByIdService,
  ) {}

  @EmitEvent('tools.customFieldGroupEntity.created')
  @ApplySchema(ToolsCustomFieldGroupEntityFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldGroupEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroupEntity> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
