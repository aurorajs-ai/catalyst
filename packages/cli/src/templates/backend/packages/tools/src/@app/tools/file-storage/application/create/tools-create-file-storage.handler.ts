/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsCreateFileStorageInput, ToolsFileStorage } from '@api/graphql.js';
import { ToolsCreateFileStorageService } from '@app/tools/file-storage/application/create/tools-create-file-storage.service.js';
import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { toolsFileStorageResolveSecret } from '@app/tools/file-storage/shared/functions/index.js';
import { FileStorageCatalogProviders } from '@aurora/modules/file-storage/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateFileStorageHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateFileStorageService,
    private readonly findByIdService: ToolsFindFileStorageByIdService,
    // #region customizations
    private readonly fileStorageProviders: FileStorageCatalogProviders,
    // #endregion
  ) {}

  @EmitEvent('tools.fileStorage.created')
  @ApplySchema({ schema: ToolsFileStorageFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateFileStorageInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorage> {
    // #region customizations
    // Runs AFTER @ApplySchema: the secret arrives encrypted and no status can be present.
    const resolved = toolsFileStorageResolveSecret(this.fileStorageProviders, null, payload);
    await this.createService.main(resolved, handlerMeta);
    // #endregion

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
