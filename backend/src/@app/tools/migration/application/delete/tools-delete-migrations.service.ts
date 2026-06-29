/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsSequelizeMigrationRepository } from '@app/tools/migration';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteMigrationsService {
  constructor(private readonly repository: ToolsSequelizeMigrationRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const migrations = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (migrations.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
