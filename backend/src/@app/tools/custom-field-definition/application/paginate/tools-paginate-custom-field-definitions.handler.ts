/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateCustomFieldDefinitionsService } from '@app/tools/custom-field-definition/application/paginate/tools-paginate-custom-field-definitions.service.js';
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateCustomFieldDefinitionsHandler {
  constructor(private readonly paginateService: ToolsPaginateCustomFieldDefinitionsService) {}

  @Format(ToolsCustomFieldDefinitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
