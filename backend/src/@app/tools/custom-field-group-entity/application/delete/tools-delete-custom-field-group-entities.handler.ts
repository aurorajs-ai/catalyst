/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntity } from '@api/graphql';
import {
  ToolsDeleteCustomFieldGroupEntitiesService,
  ToolsGetCustomFieldGroupEntitiesService,
} from '@app/tools/custom-field-group-entity';
import { ToolsCustomFieldGroupEntityFieldSchema } from '@app/tools/custom-field-group-entity/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteCustomFieldGroupEntitiesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteCustomFieldGroupEntitiesService,
    private readonly getService: ToolsGetCustomFieldGroupEntitiesService,
  ) {}

  @EmitEvent('tools.customFieldGroupEntity.deleted')
  @Format(ToolsCustomFieldGroupEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroupEntity[]> {
    const customFieldGroupEntities = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return customFieldGroupEntities;
  }
}
