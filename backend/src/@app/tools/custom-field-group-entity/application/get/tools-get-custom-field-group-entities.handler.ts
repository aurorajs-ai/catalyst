/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntity } from '@api/graphql';
import { ToolsGetCustomFieldGroupEntitiesService } from '@app/tools/custom-field-group-entity';
import { ToolsCustomFieldGroupEntityFieldSchema } from '@app/tools/custom-field-group-entity/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetCustomFieldGroupEntitiesHandler {
  constructor(private readonly getService: ToolsGetCustomFieldGroupEntitiesService) {}

  @Format(ToolsCustomFieldGroupEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldGroupEntity[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
