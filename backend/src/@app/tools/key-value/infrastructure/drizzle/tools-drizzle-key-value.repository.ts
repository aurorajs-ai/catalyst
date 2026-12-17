/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import {
  ToolsCreateKeyValueInput,
  ToolsKeyValue,
  ToolsUpdateKeyValueByIdInput,
  ToolsUpdateKeyValuesInput,
} from '@api/graphql.js';
import { toolsKeyValueTable } from '@app/tools/key-value/infrastructure/drizzle/tools-drizzle-key-value.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleKeyValueRepository extends DrizzleCatalystRepository<
  typeof toolsKeyValueTable.$inferSelect,
  ToolsKeyValue,
  ToolsCreateKeyValueInput,
  ToolsUpdateKeyValueByIdInput,
  ToolsUpdateKeyValuesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = toolsKeyValueTable;
    this.queryKey = 'toolsKeyValue';
    this.aggregateName = 'ToolsKeyValue';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: ['value'],
    };
  }
}
