/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsUpdateProcedureByIdInput } from '@api/graphql';
import { ToolsUpScriptProcedureHandler } from '@app/tools/procedure';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.update')
export class ToolsUpScriptProcedureResolver {
  constructor(private readonly handler: ToolsUpScriptProcedureHandler) {}

  @Mutation('toolsUpScriptProcedure')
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
