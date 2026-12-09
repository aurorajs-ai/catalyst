/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsCreateProcedureInput } from '@api/graphql.js';
import { ToolsCreateProceduresHandler } from '@app/tools/procedure/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.procedure.create')
export class ToolsCreateProceduresResolver {
  constructor(private readonly handler: ToolsCreateProceduresHandler) {}

  @Mutation('toolsCreateProcedures')
  async main(
    @Args('payload') payload: ToolsCreateProcedureInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
