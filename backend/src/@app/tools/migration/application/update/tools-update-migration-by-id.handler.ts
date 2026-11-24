/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsMigration, ToolsUpdateMigrationByIdInput } from '@api/graphql.js';
import { ToolsFindMigrationByIdService } from '@app/tools/migration/application/find/tools-find-migration-by-id.service.js';
import { ToolsUpdateMigrationByIdService } from '@app/tools/migration/application/update/tools-update-migration-by-id.service.js';
import { ToolsMigrationFieldSchema } from '@app/tools/migration/domain/index.js';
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
  @ApplySchema({ schema: ToolsMigrationFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateMigrationByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsMigration> {
    const migration = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!migration) {
      throw new NotFoundException(`ToolsMigration with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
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
