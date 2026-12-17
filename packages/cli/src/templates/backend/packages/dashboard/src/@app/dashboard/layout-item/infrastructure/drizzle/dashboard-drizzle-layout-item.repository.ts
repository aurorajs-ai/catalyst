/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout-item.module.yaml
 */
import {
  DashboardCreateLayoutItemInput,
  DashboardLayoutItem,
  DashboardUpdateLayoutItemByIdInput,
  DashboardUpdateLayoutItemsInput,
} from '@api/graphql.js';
import { dashboardLayoutItemTable } from '@app/dashboard/layout-item/infrastructure/drizzle/dashboard-drizzle-layout-item.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class DashboardDrizzleLayoutItemRepository extends DrizzleCatalystRepository<
  typeof dashboardLayoutItemTable.$inferSelect,
  DashboardLayoutItem,
  DashboardCreateLayoutItemInput,
  DashboardUpdateLayoutItemByIdInput,
  DashboardUpdateLayoutItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = dashboardLayoutItemTable;
    this.queryKey = 'dashboardLayoutItem';
    this.aggregateName = 'DashboardLayoutItem';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
