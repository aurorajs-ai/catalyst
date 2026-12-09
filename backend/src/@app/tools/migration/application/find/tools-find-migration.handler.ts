/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration } from '@api/graphql.js';
import { ToolsFindMigrationService } from '@app/tools/migration/application/find/tools-find-migration.service.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindMigrationHandler {
  constructor(private readonly findService: ToolsFindMigrationService) {}

  @Format(ToolsMigrationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration> {
    const migration = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!migration) {
      throw new NotFoundException(`ToolsMigration not found`);
    }

    return migration;
  }
}
