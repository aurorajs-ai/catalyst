/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration, ToolsUpdateMigrationsInput } from '@api/graphql.js';
import { ToolsGetMigrationsService } from '@app/tools/migration/application/get/tools-get-migrations.service.js';
import { ToolsUpdateMigrationsService } from '@app/tools/migration/application/update/tools-update-migrations.service.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateMigrationsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: ToolsUpdateMigrationsService,
    private readonly getService: ToolsGetMigrationsService,
  ) {}

  @EmitEvent('tools.migration.updated')
  @ApplySchema({ schema: ToolsMigrationFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateMigrationsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
