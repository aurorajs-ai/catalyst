/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage } from '@api/graphql.js';
import { ToolsFindFileStorageService } from '@app/tools/file-storage/application/find/tools-find-file-storage.service.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindFileStorageHandler {
  constructor(private readonly findService: ToolsFindFileStorageService) {}

  @Format(ToolsFileStorageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorage> {
    const fileStorage = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!fileStorage) {
      throw new NotFoundException(`ToolsFileStorage not found`);
    }

    return fileStorage;
  }
}
