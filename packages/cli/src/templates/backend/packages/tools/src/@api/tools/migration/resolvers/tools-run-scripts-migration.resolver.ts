/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsUpdateMigrationByIdInput } from '@api/graphql.js';
import { ToolsRunScriptsMigrationHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
