/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateTableViewsService } from '@app/tools/table-view/application/paginate/tools-paginate-table-views.service.js';
import { ToolsTableViewFieldSchema } from '@app/tools/table-view/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateTableViewsHandler {
  constructor(private readonly paginateService: ToolsPaginateTableViewsService) {}

  @Format(ToolsTableViewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
