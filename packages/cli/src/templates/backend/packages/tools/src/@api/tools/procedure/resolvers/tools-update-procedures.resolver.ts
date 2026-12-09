/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedure, ToolsUpdateProceduresInput } from '@api/graphql.js';
import { ToolsUpdateProceduresHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.update')
export class ToolsUpdateProceduresResolver {
  constructor(private readonly handler: ToolsUpdateProceduresHandler) {}

  @Mutation('toolsUpdateProcedures')
  async main(
    @Args('payload') payload: ToolsUpdateProceduresInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsProcedure[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
