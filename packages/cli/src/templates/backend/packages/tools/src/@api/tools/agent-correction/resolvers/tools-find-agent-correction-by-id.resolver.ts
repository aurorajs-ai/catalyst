/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrection } from '@api/graphql.js';
import { ToolsFindAgentCorrectionByIdHandler } from '@app/tools/agent-correction/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.agentCorrection.get')
export class ToolsFindAgentCorrectionByIdResolver {
  constructor(private readonly handler: ToolsFindAgentCorrectionByIdHandler) {}

  @Query('toolsFindAgentCorrectionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsAgentCorrection> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
