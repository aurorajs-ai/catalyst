/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-activation.module.yaml
 */
import { ToolsAgentActivation } from '@api/graphql.js';
import { ToolsGetAgentActivationsService } from '@app/tools/agent-activation/application/get/tools-get-agent-activations.service.js';
import { ToolsAgentActivationFieldSchema } from '@app/tools/agent-activation/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetAgentActivationsHandler {
  constructor(private readonly getService: ToolsGetAgentActivationsService) {}

  @Format(ToolsAgentActivationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsAgentActivation[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
