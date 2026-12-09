/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration } from '@api/graphql.js';
import { ToolsDeleteMigrationsHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.migration.delete')
export class ToolsDeleteMigrationsResolver {
  constructor(private readonly handler: ToolsDeleteMigrationsHandler) {}

  @Mutation('toolsDeleteMigrations')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsMigration[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
