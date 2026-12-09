/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration } from '@api/graphql.js';
import { ToolsGetMigrationsHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.migration.get')
export class ToolsGetMigrationsResolver {
  constructor(private readonly handler: ToolsGetMigrationsHandler) {}

  @Query('toolsGetMigrations')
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
