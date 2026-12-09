/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting
 */
import { defineRelations } from 'drizzle-orm';

import { reportingReportCategoryTable } from '@app/reporting/report-category/index.js';
import { reportingReportFavoriteTable } from '@app/reporting/report-favorite/index.js';
import { reportingReportTable } from '@app/reporting/report/index.js';

export const reportingSchema = {
  reportingReport: reportingReportTable,
  reportingReportFavorite: reportingReportFavoriteTable,
  reportingReportCategory: reportingReportCategoryTable,
};

export const reportingRelations = defineRelations(reportingSchema, (r) => ({
  reportingReport: {
    category: r.one.reportingReportCategory({
      from: r.reportingReport.categoryId,
      to: r.reportingReportCategory.id,
    }),
  },
  reportingReportFavorite: {
    report: r.one.reportingReport({
      from: r.reportingReportFavorite.reportId,
      to: r.reportingReport.id,
    }),
  },
  reportingReportCategory: {
    reports: r.many.reportingReport({
      from: r.reportingReportCategory.id,
      to: r.reportingReport.categoryId,
    }),
  },
}));
