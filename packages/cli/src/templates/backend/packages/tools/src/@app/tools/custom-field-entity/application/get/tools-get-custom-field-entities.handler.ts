/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsGetCustomFieldEntitiesService } from '@app/tools/custom-field-entity/application/get/tools-get-custom-field-entities.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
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
