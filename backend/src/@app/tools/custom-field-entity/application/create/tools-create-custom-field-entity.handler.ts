/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCreateCustomFieldEntityInput, ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsCreateCustomFieldEntityService } from '@app/tools/custom-field-entity/application/create/tools-create-custom-field-entity.service.js';
import { ToolsFindCustomFieldEntityByIdService } from '@app/tools/custom-field-entity/application/find/tools-find-custom-field-entity-by-id.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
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
  @ApplySchema({ schema: ToolsCustomFieldEntityFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateCustomFieldEntityInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
