/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableView } from '@api/graphql.js';
import { ToolsGetTableViewsService } from '@app/tools/table-view/application/get/tools-get-table-views.service.js';
import { ToolsTableViewFieldSchema } from '@app/tools/table-view/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetTableViewsHandler {
  constructor(private readonly getService: ToolsGetTableViewsService) {}

  @Format(ToolsTableViewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsTableView[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
