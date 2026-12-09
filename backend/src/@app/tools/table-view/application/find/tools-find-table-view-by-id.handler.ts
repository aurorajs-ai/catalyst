/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsTableView } from '@api/graphql.js';
import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import { ToolsTableViewFieldSchema } from '@app/tools/table-view/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindTableViewByIdHandler {
  constructor(private readonly findByIdService: ToolsFindTableViewByIdService) {}

  @Format(ToolsTableViewFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsTableView> {
    const tableView = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!tableView) {
      throw new NotFoundException(`ToolsTableView with id: ${id}, not found`);
    }

    return tableView;
  }
}
