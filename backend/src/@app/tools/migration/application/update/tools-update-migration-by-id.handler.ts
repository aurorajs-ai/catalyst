/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsMigration, ToolsUpdateMigrationByIdInput } from '@api/graphql';
import {
  ToolsFindMigrationByIdService,
  ToolsUpdateMigrationByIdService,
} from '@app/tools/migration';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateMigrationByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateMigrationByIdService,
    private readonly findByIdService: ToolsFindMigrationByIdService,
  ) {}

  @EmitEvent('tools.migration.updated')
  @ApplySchema(ToolsMigrationFieldSchema)
  async main(
    payload: ToolsUpdateMigrationByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration> {
    const migration = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!migration) {
      throw new NotFoundException(`ToolsMigration with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, migration);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
