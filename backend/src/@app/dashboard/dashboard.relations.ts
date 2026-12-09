/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard
 */
import { defineRelations } from 'drizzle-orm';

import { dashboardLayoutItemTable } from '@app/dashboard/layout-item/index.js';
import { dashboardLayoutTable } from '@app/dashboard/layout/index.js';

export const dashboardSchema = {
  dashboardLayout: dashboardLayoutTable,
  dashboardLayoutItem: dashboardLayoutItemTable,
};

export const dashboardRelations = defineRelations(dashboardSchema, (r) => ({
  dashboardLayout: {
    items: r.many.dashboardLayoutItem({
      from: r.dashboardLayout.id,
      to: r.dashboardLayoutItem.layoutId,
    }),
  },
  dashboardLayoutItem: {
    layout: r.one.dashboardLayout({
      from: r.dashboardLayoutItem.layoutId,
      to: r.dashboardLayout.id,
    }),
  },
}));
