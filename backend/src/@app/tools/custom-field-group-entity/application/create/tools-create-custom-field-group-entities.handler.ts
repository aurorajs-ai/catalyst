/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCreateCustomFieldGroupEntityInput } from '@api/graphql';
import { ToolsCreateCustomFieldGroupEntitiesService } from '@app/tools/custom-field-group-entity';
import { ToolsCustomFieldGroupEntityFieldSchema } from '@app/tools/custom-field-group-entity/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateCustomFieldGroupEntitiesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateCustomFieldGroupEntitiesService,
  ) {}

  @EmitEvent('tools.customFieldGroupEntity.created', { returnInputPayload: true })
  @ApplySchema(ToolsCustomFieldGroupEntityFieldSchema)
  async main(
    payload: ToolsCreateCustomFieldGroupEntityInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
