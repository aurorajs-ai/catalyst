/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsUpdateAgentCorrectionByIdInput } from '@api/graphql.js';
import { ToolsReviewAgentCorrectionHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCorrection.review')
export class ToolsReviewAgentCorrectionResolver {
  constructor(private readonly handler: ToolsReviewAgentCorrectionHandler) {}

  @Mutation('toolsReviewAgentCorrection')
  async main(
    @Args('payload') payload: ToolsUpdateAgentCorrectionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
