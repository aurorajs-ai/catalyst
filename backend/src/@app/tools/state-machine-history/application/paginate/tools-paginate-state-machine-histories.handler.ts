/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateStateMachineHistoriesService } from '@app/tools/state-machine-history/application/paginate/tools-paginate-state-machine-histories.service.js';
import { ToolsStateMachineHistoryFieldSchema } from '@app/tools/state-machine-history/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateStateMachineHistoriesHandler {
  constructor(private readonly paginateService: ToolsPaginateStateMachineHistoriesService) {}

  @Format(ToolsStateMachineHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
