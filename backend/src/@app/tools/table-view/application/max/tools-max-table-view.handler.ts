/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsMaxTableViewService } from '@app/tools/table-view/application/max/tools-max-table-view.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsMaxTableViewHandler {
  constructor(private readonly maxService: ToolsMaxTableViewService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.maxService.main(column, queryStatement, constraint, handlerMeta);
  }
}
