/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsCreateMigrationInput } from '@api/graphql.js';
import { ToolsCreateMigrationsHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.migration.create')
export class ToolsCreateMigrationsResolver {
  constructor(private readonly handler: ToolsCreateMigrationsHandler) {}

  @Mutation('toolsCreateMigrations')
  async main(
    @Args('payload') payload: ToolsCreateMigrationInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
