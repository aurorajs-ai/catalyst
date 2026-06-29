/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsUpdateMigrationByIdInput } from '@api/graphql';
import { ToolsRunScriptsMigrationHandler } from '@app/tools/migration';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.migration.update')
export class ToolsRunScriptsMigrationResolver {
  constructor(private readonly handler: ToolsRunScriptsMigrationHandler) {}

  @Mutation('toolsRunScriptsMigration')
  async main(
    @Args('payload') payload: ToolsUpdateMigrationByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
