/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsCreateMigrationInput, ToolsMigration } from '@api/graphql.js';
import { ToolsCreateMigrationHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.migration.create')
export class ToolsCreateMigrationResolver {
  constructor(private readonly handler: ToolsCreateMigrationHandler) {}

  @Mutation('toolsCreateMigration')
  async main(
    @Args('payload') payload: ToolsCreateMigrationInput,
    @Timezone() timezone?: string,
  ): Promise<ToolsMigration> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
