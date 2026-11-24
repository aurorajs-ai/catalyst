/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateCustomFieldEntitiesService } from '@app/tools/custom-field-entity/application/paginate/tools-paginate-custom-field-entities.service.js';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateCustomFieldEntitiesHandler {
  constructor(private readonly paginateService: ToolsPaginateCustomFieldEntitiesService) {}

  @Format(ToolsCustomFieldEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
