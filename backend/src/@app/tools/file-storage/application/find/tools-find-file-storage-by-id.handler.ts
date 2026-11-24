/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage } from '@api/graphql.js';
import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindFileStorageByIdHandler {
  constructor(private readonly findByIdService: ToolsFindFileStorageByIdService) {}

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

    return fileStorage;
  }
}
