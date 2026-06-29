/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsUpdateMigrationsInput } from '@api/graphql';
import { ToolsSequelizeMigrationRepository } from '@app/tools/migration';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateMigrationsService {
  constructor(private readonly repository: ToolsSequelizeMigrationRepository) {}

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
