/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import {
  ToolsCreateFileStorageInput,
  ToolsFileStorage,
  ToolsUpdateFileStorageByIdInput,
  ToolsUpdateFileStoragesInput,
} from '@api/graphql.js';
import { toolsFileStorageTable } from '@app/tools/file-storage/infrastructure/drizzle/tools-drizzle-file-storage.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleFileStorageRepository extends DrizzleCatalystRepository<
  typeof toolsFileStorageTable.$inferSelect,
  ToolsFileStorage,
  ToolsCreateFileStorageInput,
  ToolsUpdateFileStorageByIdInput,
  ToolsUpdateFileStoragesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsFileStorageTable;
    this.queryKey = 'toolsFileStorage';
    this.aggregateName = 'ToolsFileStorage';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: ['secret'],
    };
  }
}
