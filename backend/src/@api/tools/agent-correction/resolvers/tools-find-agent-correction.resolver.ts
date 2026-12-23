/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrection } from '@api/graphql.js';
import { ToolsFindAgentCorrectionHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCorrection.get')
export class ToolsFindAgentCorrectionResolver {
  constructor(private readonly handler: ToolsFindAgentCorrectionHandler) {}

  @Query('toolsFindAgentCorrection')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentCorrection> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
