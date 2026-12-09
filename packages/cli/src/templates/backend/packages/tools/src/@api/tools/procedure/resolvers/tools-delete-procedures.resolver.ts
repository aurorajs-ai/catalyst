/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedure } from '@api/graphql.js';
import { ToolsDeleteProceduresHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.delete')
export class ToolsDeleteProceduresResolver {
  constructor(private readonly handler: ToolsDeleteProceduresHandler) {}

  @Mutation('toolsDeleteProcedures')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsProcedure[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
