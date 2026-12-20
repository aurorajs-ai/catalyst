/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { ToolsFileStorage } from '@api/graphql.js';
import { ToolsDeleteFileStoragesService } from '@app/tools/file-storage/application/delete/tools-delete-file-storages.service.js';
import { ToolsGetFileStoragesService } from '@app/tools/file-storage/application/get/tools-get-file-storages.service.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { toolsFileStorageTranslateDeleteError } from '@app/tools/file-storage/shared/functions/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteFileStoragesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteFileStoragesService,
    private readonly getService: ToolsGetFileStoragesService,
  ) {}

  @EmitEvent('tools.fileStorage.deleted')
  @Format(ToolsFileStorageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorage[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const fileStorages = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    // #region customizations
    try {
      await this.deleteService.main(queryStatement, constraint, handlerMeta);
    } catch (error) {
      throw toolsFileStorageTranslateDeleteError(error);
    }
    // #endregion

    return fileStorages;
  }
}
