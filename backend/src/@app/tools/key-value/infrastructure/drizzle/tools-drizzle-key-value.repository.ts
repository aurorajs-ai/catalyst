/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import {
  ToolsCreateKeyValueInput,
  ToolsKeyValue,
  ToolsUpdateKeyValueByIdInput,
  ToolsUpdateKeyValuesInput,
} from '@api/graphql';
import { toolsKeyValueTable } from '@app/tools/key-value';
import {
  AuditingRunner,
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
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsKeyValueTable;
    this.queryKey = 'toolsKeyValue';
    this.aggregateName = 'ToolsKeyValue';
  }
}
