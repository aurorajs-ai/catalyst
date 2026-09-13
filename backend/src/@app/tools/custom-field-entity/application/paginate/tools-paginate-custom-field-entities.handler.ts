/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-entity.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ToolsPaginateCustomFieldEntitiesService } from '@app/tools/custom-field-entity/application/paginate/tools-paginate-custom-field-entities.service';
import { ToolsCustomFieldEntityFieldSchema } from '@app/tools/custom-field-entity/domain';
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
