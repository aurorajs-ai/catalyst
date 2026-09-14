/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsCreateMigrationInput, ToolsMigration } from '@api/graphql';
import { ToolsCreateMigrationService } from '@app/tools/migration/application/create/tools-create-migration.service';
import { ToolsFindMigrationByIdService } from '@app/tools/migration/application/find/tools-find-migration-by-id.service';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateMigrationHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateMigrationService,
    private readonly findByIdService: ToolsFindMigrationByIdService,
  ) {}

  @EmitEvent('tools.migration.created')
  @ApplySchema({ schema: ToolsMigrationFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateMigrationInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
