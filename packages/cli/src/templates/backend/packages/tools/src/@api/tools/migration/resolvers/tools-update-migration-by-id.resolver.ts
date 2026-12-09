/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration, ToolsUpdateMigrationByIdInput } from '@api/graphql.js';
import { ToolsUpdateMigrationByIdHandler } from '@app/tools/migration/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.migration.update')
export class ToolsUpdateMigrationByIdResolver {
  constructor(private readonly handler: ToolsUpdateMigrationByIdHandler) {}

  @Mutation('toolsUpdateMigrationById')
  async main(
    @Args('payload') payload: ToolsUpdateMigrationByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsMigration> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
