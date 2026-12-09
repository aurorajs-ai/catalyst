/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import {
  ToolsCreateTableViewInput,
  ToolsTableView,
  ToolsUpdateTableViewByIdInput,
  ToolsUpdateTableViewsInput,
} from '@api/graphql.js';
import { toolsTableViewTable } from '@app/tools/table-view/infrastructure/drizzle/tools-drizzle-table-view.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleTableViewRepository extends DrizzleCatalystRepository<
  typeof toolsTableViewTable.$inferSelect,
  ToolsTableView,
  ToolsCreateTableViewInput,
  ToolsUpdateTableViewByIdInput,
  ToolsUpdateTableViewsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsTableViewTable;
    this.queryKey = 'toolsTableView';
    this.aggregateName = 'ToolsTableView';
  }
}
