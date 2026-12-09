/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsUpdateProcedureByIdInput } from '@api/graphql.js';
import { ToolsRunScriptsProcedureHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.update')
export class ToolsRunScriptsProcedureResolver {
  constructor(private readonly handler: ToolsRunScriptsProcedureHandler) {}

  @Mutation('toolsRunScriptsProcedure')
  async main(
    @Args('payload') payload: ToolsUpdateProcedureByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
