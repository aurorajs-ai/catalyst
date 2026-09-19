import { ReportingCreateReportCategoryInput } from '@api/graphql.js';
import { ReportingDrizzleReportCategoryRepository } from '@app/reporting/report-category/infrastructure/drizzle/reporting-drizzle-report-category.repository.js';
import { Injectable } from '@nestjs/common';

/**
 * Bulk-seeds report categories INSERT-ONLY. `report-category` is an operator-editable
 * CRUD entity (`reportCategory.update` permission exists), NOT a code-owned `isSystem`
 * row — an operator's color edit must never be overwritten by a reboot. The insert-only
 * policy (`{ conflictTarget: ['name'] }`, backed by the `name` unique index, WITHOUT
 * `conflictUpdateFields` so the Drizzle engine emits `ON CONFLICT ... DO NOTHING`) is
 * therefore OWNED by this service, not by the caller: there is no `options` parameter,
 * so nothing can accidentally forward `conflictUpdateFields` here. See design.md D2.
 */
@Injectable()
export class ReportingSeedReportCategoriesService {
  constructor(private readonly repository: ReportingDrizzleReportCategoryRepository) {}

  async seedAll(categories: ReportingCreateReportCategoryInput[]): Promise<void> {
    await this.repository.insert(categories, { insertOptions: { conflictTarget: ['name'] } });
  }
}
