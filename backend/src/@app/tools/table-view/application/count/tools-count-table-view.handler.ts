/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsCountTableViewService } from '@app/tools/table-view/application/count/tools-count-table-view.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCountTableViewHandler {
  constructor(private readonly countService: ToolsCountTableViewService) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.countService.main(queryStatement, constraint, handlerMeta);
  }
}
