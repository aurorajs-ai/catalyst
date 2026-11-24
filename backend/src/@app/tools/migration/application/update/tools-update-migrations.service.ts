/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsUpdateMigrationsInput } from '@api/graphql.js';
import { ToolsDrizzleMigrationRepository } from '@app/tools/migration/infrastructure/drizzle/tools-drizzle-migration.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateMigrationsService {
  constructor(private readonly repository: ToolsDrizzleMigrationRepository) {}

  async main(
    payload: ToolsUpdateMigrationsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
