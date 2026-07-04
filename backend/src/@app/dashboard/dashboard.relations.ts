/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard
 */
import { defineRelations } from 'drizzle-orm';

import { dashboardLayoutTable } from '@app/dashboard/layout';
// MANUALLY COMPLETED — the CLI aborted mid-regen on layout-item (its api-side
// GraphQL emission crashes on a module with ALL operations excluded), so this
// registration block never got written. Mirrors what the codegen emits for
// every other module; remove if a fixed CLI regen re-emits it.
import { dashboardLayoutItemTable } from '@app/dashboard/layout-item';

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
}));
