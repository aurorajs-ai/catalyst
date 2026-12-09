/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ToolsSumTableViewService } from '@app/tools/table-view/application/sum/tools-sum-table-view.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsSumTableViewHandler {
  constructor(private readonly sumService: ToolsSumTableViewService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.sumService.main(column, queryStatement, constraint, handlerMeta);
  }
}
