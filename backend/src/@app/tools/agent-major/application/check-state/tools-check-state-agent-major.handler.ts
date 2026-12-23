/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentMajor } from '@api/graphql.js';
import { ToolsDrizzleAgentMajorRepository } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.repository.js';
import { toolsAgentMajorNotFound } from '@app/tools/agent/domain/index.js';
// The file and not the services barrel: the cycle through this module barrel leaves it undefined.
import { ToolsAgentStateService } from '@app/tools/agent/shared/services/tools-agent-state.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCheckStateAgentMajorHandler {
  constructor(
    private readonly repository: ToolsDrizzleAgentMajorRepository,
    private readonly stateService: ToolsAgentStateService,
  ) {}

  /** Checks the active version now and returns the major version with its fresh state. */
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentMajor> {
    const found = await this.repository.findById(id, { constraint, handlerMeta });
    if (!found) throw toolsAgentMajorNotFound(id);

    await this.stateService.check(id);

    return this.repository.findById(id, { constraint, handlerMeta });
  }
}
