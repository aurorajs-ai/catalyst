/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage } from '@api/graphql.js';
import { ToolsDeleteFileStorageByIdService } from '@app/tools/file-storage/application/delete/tools-delete-file-storage-by-id.service.js';
import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { toolsFileStorageTranslateDeleteError } from '@app/tools/file-storage/shared/functions/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteFileStorageByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteFileStorageByIdService,
    private readonly findByIdService: ToolsFindFileStorageByIdService,
  ) {}

  @EmitEvent('tools.fileStorage.deleted')
  @Format(ToolsFileStorageFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorage> {
    const fileStorage = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!fileStorage) {
      throw new NotFoundException(`ToolsFileStorage with id: ${id}, not found`);
    }

    // #region customizations
    try {
      await this.deleteByIdService.main(id, constraint, handlerMeta);
    } catch (error) {
      throw toolsFileStorageTranslateDeleteError(error);
    }
    // #endregion

    return fileStorage;
  }
}
