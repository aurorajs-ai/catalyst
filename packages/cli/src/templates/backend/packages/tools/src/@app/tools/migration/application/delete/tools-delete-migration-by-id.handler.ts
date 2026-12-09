/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration } from '@api/graphql.js';
import { ToolsDeleteMigrationByIdService } from '@app/tools/migration/application/delete/tools-delete-migration-by-id.service.js';
import { ToolsFindMigrationByIdService } from '@app/tools/migration/application/find/tools-find-migration-by-id.service.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteMigrationByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteMigrationByIdService,
    private readonly findByIdService: ToolsFindMigrationByIdService,
  ) {}

  @EmitEvent('tools.migration.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return migration;
  }
}
