/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage } from '@api/graphql.js';
import { ToolsGetFileStoragesService } from '@app/tools/file-storage/application/get/tools-get-file-storages.service.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetFileStoragesHandler {
  constructor(private readonly getService: ToolsGetFileStoragesService) {}

  @Format(ToolsFileStorageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorage[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
