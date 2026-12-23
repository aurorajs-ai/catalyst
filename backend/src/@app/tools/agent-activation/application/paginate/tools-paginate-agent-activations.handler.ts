/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateAgentActivationsService } from '@app/tools/agent-activation/application/paginate/tools-paginate-agent-activations.service.js';
import { ToolsAgentActivationFieldSchema } from '@app/tools/agent-activation/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentActivationsHandler {
  constructor(private readonly paginateService: ToolsPaginateAgentActivationsService) {}

  @Format(ToolsAgentActivationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
