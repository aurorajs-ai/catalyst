/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsMigration } from '@api/graphql';
import { ToolsSequelizeMigrationRepository } from '@app/tools/migration';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindMigrationByIdService {
  constructor(private readonly repository: ToolsSequelizeMigrationRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
