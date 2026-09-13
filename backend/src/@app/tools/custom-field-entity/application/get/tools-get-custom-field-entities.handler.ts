/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-entity.aurora.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql';
import { ToolsGetCustomFieldEntitiesService } from '@app/tools/custom-field-entity/application/get/tools-get-custom-field-entities.service';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetCustomFieldEntitiesHandler {
  constructor(private readonly getService: ToolsGetCustomFieldEntitiesService) {}

  @Format(ToolsCustomFieldEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsCustomFieldEntity[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
