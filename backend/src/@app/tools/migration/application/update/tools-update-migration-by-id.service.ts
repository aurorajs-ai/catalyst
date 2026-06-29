/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsUpdateMigrationByIdInput } from '@api/graphql';
import { ToolsSequelizeMigrationRepository } from '@app/tools/migration';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateMigrationByIdService {
  constructor(private readonly repository: ToolsSequelizeMigrationRepository) {}

  async main(
    payload: ToolsUpdateMigrationByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
