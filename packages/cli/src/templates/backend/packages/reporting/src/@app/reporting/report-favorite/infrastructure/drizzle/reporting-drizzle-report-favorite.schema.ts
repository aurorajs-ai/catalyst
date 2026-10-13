/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { boolean, pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const reportingReportFavoriteTable = pgTable(
  'reporting_report_favorite',
  {
    reportId: uuid('report_id').notNull(),
    accountId: uuid('account_id').notNull(),
    isFavorite: boolean('is_favorite').notNull().default(true),
  },
  (table) => [primaryKey({ columns: [table.reportId, table.accountId] })],
);
