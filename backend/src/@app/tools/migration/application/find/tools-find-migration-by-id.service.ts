/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration } from '@api/graphql.js';
import { ToolsDrizzleMigrationRepository } from '@app/tools/migration/infrastructure/drizzle/tools-drizzle-migration.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindMigrationByIdService {
  constructor(private readonly repository: ToolsDrizzleMigrationRepository) {}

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
