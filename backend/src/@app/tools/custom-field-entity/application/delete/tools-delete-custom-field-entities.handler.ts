/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsDeleteCustomFieldEntitiesService } from '@app/tools/custom-field-entity/application/delete/tools-delete-custom-field-entities.service.js';
import { ToolsGetCustomFieldEntitiesService } from '@app/tools/custom-field-entity/application/get/tools-get-custom-field-entities.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldEntitiesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteCustomFieldEntitiesService,
    private readonly getService: ToolsGetCustomFieldEntitiesService,
  ) {}

  @EmitEvent('tools.customFieldEntity.deleted')
  @Format(ToolsCustomFieldEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity[]> {
    const customFieldEntities = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return customFieldEntities;
  }
}
