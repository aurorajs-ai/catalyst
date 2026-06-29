/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsMigration, ToolsUpdateMigrationsInput } from '@api/graphql';
import { ToolsGetMigrationsService, ToolsUpdateMigrationsService } from '@app/tools/migration';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain';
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
  @ApplySchema(ToolsMigrationFieldSchema)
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
