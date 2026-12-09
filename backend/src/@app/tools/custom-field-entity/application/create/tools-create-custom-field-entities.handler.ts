/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCreateCustomFieldEntityInput } from '@api/graphql.js';
import { ToolsCreateCustomFieldEntitiesService } from '@app/tools/custom-field-entity/application/create/tools-create-custom-field-entities.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldEntitiesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldEntitiesService,
  ) {}

  @EmitEvent('tools.customFieldEntity.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsCustomFieldEntityFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateCustomFieldEntityInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
