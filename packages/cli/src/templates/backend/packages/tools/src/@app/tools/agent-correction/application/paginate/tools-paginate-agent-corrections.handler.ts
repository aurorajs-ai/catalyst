/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentCorrectionsService } from '@app/tools/agent-correction/application/paginate/tools-paginate-agent-corrections.service.js';
import { ToolsAgentCorrectionFieldSchema } from '@app/tools/agent-correction/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentCorrectionsHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentCorrectionsService) {}

  @Format(ToolsAgentCorrectionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
