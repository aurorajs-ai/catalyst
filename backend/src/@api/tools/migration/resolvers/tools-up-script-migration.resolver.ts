/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsUpdateMigrationByIdInput } from '@api/graphql.js';
import { ToolsUpScriptMigrationHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.migration.update')
export class ToolsUpScriptMigrationResolver {
  constructor(private readonly handler: ToolsUpScriptMigrationHandler) {}

  @Mutation('toolsUpScriptMigration')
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
