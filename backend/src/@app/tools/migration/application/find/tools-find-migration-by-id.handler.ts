/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration } from '@api/graphql.js';
import { ToolsFindMigrationByIdService } from '@app/tools/migration/application/find/tools-find-migration-by-id.service.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindMigrationByIdHandler {
  constructor(private readonly findByIdService: ToolsFindMigrationByIdService) {}

  @Format(ToolsMigrationFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration> {
    const migration = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!migration) {
      throw new NotFoundException(`ToolsMigration with id: ${id}, not found`);
    }

    return migration;
  }
}
