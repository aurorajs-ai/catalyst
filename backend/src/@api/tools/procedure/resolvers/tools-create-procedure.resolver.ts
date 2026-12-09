/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsCreateProcedureInput, ToolsProcedure } from '@api/graphql.js';
import { ToolsCreateProcedureHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.create')
export class ToolsCreateProcedureResolver {
  constructor(private readonly handler: ToolsCreateProcedureHandler) {}

  @Mutation('toolsCreateProcedure')
  async main(
    @Args('payload') payload: ToolsCreateProcedureInput,
    @Timezone() timezone?: string,
  ): Promise<ToolsProcedure> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
