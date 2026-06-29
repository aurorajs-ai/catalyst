/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsProcedure } from '@api/graphql';
import { ToolsDeleteProcedureByIdHandler } from '@app/tools/procedure';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.delete')
export class ToolsDeleteProcedureByIdResolver {
  constructor(private readonly handler: ToolsDeleteProcedureByIdHandler) {}

  @Mutation('toolsDeleteProcedureById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsProcedure> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
