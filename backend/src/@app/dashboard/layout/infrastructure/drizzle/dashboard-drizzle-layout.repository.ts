/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 */
import {
  DashboardCreateLayoutInput,
  DashboardLayout,
  DashboardUpdateLayoutByIdInput,
  DashboardUpdateLayoutsInput,
} from '@api/graphql.js';
import { dashboardLayoutTable } from '@app/dashboard/layout/infrastructure/drizzle/dashboard-drizzle-layout.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class DashboardDrizzleLayoutRepository extends DrizzleCatalystRepository<
  typeof dashboardLayoutTable.$inferSelect,
  DashboardLayout,
  DashboardCreateLayoutInput,
  DashboardUpdateLayoutByIdInput,
  DashboardUpdateLayoutsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = dashboardLayoutTable;
    this.queryKey = 'dashboardLayout';
    this.aggregateName = 'DashboardLayout';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
