/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsCreateMigrationInput } from '@api/graphql.js';
import { ToolsCreateMigrationsService } from '@app/tools/migration/application/create/tools-create-migrations.service.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateMigrationsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateMigrationsService,
  ) {}

  @EmitEvent('tools.migration.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsMigrationFieldSchema, operation: 'create' })
  async main(payload: ToolsCreateMigrationInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
