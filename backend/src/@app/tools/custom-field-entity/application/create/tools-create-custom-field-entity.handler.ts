/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-entity.aurora.yaml
 */
import { ToolsCreateCustomFieldEntityInput, ToolsCustomFieldEntity } from '@api/graphql';
import {
  ToolsCreateCustomFieldEntityService,
  ToolsFindCustomFieldEntityByIdService,
} from '@app/tools/custom-field-entity';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldEntityHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldEntityService,
    private readonly findByIdService: ToolsFindCustomFieldEntityByIdService,
  ) {}

  @EmitEvent('tools.customFieldEntity.created')
  @ApplySchema(ToolsCustomFieldEntityFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
