/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedure, ToolsUpdateProcedureByIdInput } from '@api/graphql.js';
import { ToolsUpdateProcedureByIdHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.update')
export class ToolsUpdateProcedureByIdResolver {
  constructor(private readonly handler: ToolsUpdateProcedureByIdHandler) {}

  @Mutation('toolsUpdateProcedureById')
  async main(
    @Args('payload') payload: ToolsUpdateProcedureByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsProcedure> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
