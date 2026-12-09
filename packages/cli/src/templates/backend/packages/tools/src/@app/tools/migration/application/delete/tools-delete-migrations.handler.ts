/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration } from '@api/graphql.js';
import { ToolsDeleteMigrationsService } from '@app/tools/migration/application/delete/tools-delete-migrations.service.js';
import { ToolsGetMigrationsService } from '@app/tools/migration/application/get/tools-get-migrations.service.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteMigrationsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteMigrationsService,
    private readonly getService: ToolsGetMigrationsService,
  ) {}

  @EmitEvent('tools.migration.deleted')
  @Format(ToolsMigrationFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration[]> {
    const migrations = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return migrations;
  }
}
