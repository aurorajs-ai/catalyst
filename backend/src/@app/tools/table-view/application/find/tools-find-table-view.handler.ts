/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableView } from '@api/graphql.js';
import { ToolsFindTableViewService } from '@app/tools/table-view/application/find/tools-find-table-view.service.js';
import { ToolsTableViewFieldSchema } from '@app/tools/table-view/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindTableViewHandler {
  constructor(private readonly findService: ToolsFindTableViewService) {}

  @Format(ToolsTableViewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsTableView> {
    const tableView = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!tableView) {
      throw new NotFoundException(`ToolsTableView not found`);
    }

    return tableView;
  }
}
