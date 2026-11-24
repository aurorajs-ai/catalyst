/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateFileStoragesService } from '@app/tools/file-storage/application/paginate/tools-paginate-file-storages.service.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateFileStoragesHandler {
  constructor(private readonly paginateService: ToolsPaginateFileStoragesService) {}

  @Format(ToolsFileStorageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
