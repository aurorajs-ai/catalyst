import { ReportingCreateReportCategoryInput } from '@api/graphql';
import { ReportingSequelizeReportCategoryRepository } from '@app/reporting/report-category';
import { Injectable } from '@nestjs/common';

/**
 * Bulk-seeds report categories INSERT-ONLY. `report-category` is an operator-editable
 * CRUD entity (`reportCategory.update` permission exists), NOT a code-owned `isSystem`
 * row — an operator's color edit must never be overwritten by a reboot. The insert-only
 * policy (`{ ignoreDuplicates: true }`, backed by the `name` unique index) is therefore
 * OWNED by this service, not by the caller: there is no `options` parameter, so nothing
 * can accidentally forward `updateOnDuplicate` here. See design.md D2.
 */
@Injectable()
export class ReportingSeedReportCategoriesService {
  constructor(private readonly repository: ReportingSequelizeReportCategoryRepository) {}

  async seedAll(categories: ReportingCreateReportCategoryInput[]): Promise<void> {
    await this.repository.insert(categories, { insertOptions: { ignoreDuplicates: true } });
  }
}
