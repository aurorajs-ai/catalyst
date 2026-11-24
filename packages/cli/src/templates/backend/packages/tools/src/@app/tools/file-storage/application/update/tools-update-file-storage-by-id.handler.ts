/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage, ToolsUpdateFileStorageByIdInput } from '@api/graphql.js';
import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import { ToolsUpdateFileStorageByIdService } from '@app/tools/file-storage/application/update/tools-update-file-storage-by-id.service.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { toolsFileStorageResolveSecret } from '@app/tools/file-storage/shared/functions/index.js';
import { FileStorageCatalogProviders } from '@aurora/modules/file-storage/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateFileStorageByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ToolsUpdateFileStorageByIdService,
    private readonly findByIdService: ToolsFindFileStorageByIdService,
    // #region customizations
    private readonly fileStorageProviders: FileStorageCatalogProviders,
    // #endregion
  ) {}

  @EmitEvent('tools.fileStorage.updated')
  @ApplySchema({ schema: ToolsFileStorageFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateFileStorageByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorage> {
    const fileStorage = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!fileStorage) {
      throw new NotFoundException(`ToolsFileStorage with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    // #region customizations
    // The persisted record comes from the service, so its secret is raw ciphertext, not masked.
    const resolved = toolsFileStorageResolveSecret(this.fileStorageProviders, fileStorage, payload);
    // #endregion
    const dataToUpdate = Obj.diffAtomic(resolved, fileStorage);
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
