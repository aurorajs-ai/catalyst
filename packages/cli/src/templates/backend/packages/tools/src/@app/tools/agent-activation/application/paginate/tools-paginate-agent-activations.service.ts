/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivation } from '@api/graphql.js';
import { ToolsDrizzleAgentActivationRepository } from '@app/tools/agent-activation/infrastructure/drizzle/tools-drizzle-agent-activation.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateAgentActivationsService {
  constructor(private readonly repository: ToolsDrizzleAgentActivationRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ToolsAgentActivation>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
