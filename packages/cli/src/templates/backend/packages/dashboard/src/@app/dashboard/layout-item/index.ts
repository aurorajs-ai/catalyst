/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout-item.module.yaml
 *
 * MANUALLY MAINTAINED — layout-item has NO public surface; it is only read/written through
 * the layout's principal-scoped my-layout / save-my-layout flow (IDOR hardening, see
 * layout-item.module.yaml excludedFiles). Only the create handler/service plus the get,
 * find-by-id and delete-by-id SERVICES survive because save-my-layout reuses them (the
 * create handler calls find-by-id to return the hydrated item); every generic transport and
 * read handler is gone. Re-apply this pruned surface after regen.
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { DashboardDrizzleLayoutItemRepository } from './infrastructure/drizzle/dashboard-drizzle-layout-item.repository.js';
export { dashboardLayoutItemTable } from './infrastructure/drizzle/dashboard-drizzle-layout-item.schema.js';

// 3 - import services (before their re-export: drizzle-kit's schema parser
//     rejects `export { X }` appearing before `import { X }`, even though ES
//     hoisting makes it legal — order matters for tooling, not for runtime)
import { DashboardCreateLayoutItemService } from './application/create/dashboard-create-layout-item.service.js';
import { DashboardDeleteLayoutItemByIdService } from './application/delete/dashboard-delete-layout-item-by-id.service.js';
import { DashboardFindLayoutItemByIdService } from './application/find/dashboard-find-layout-item-by-id.service.js';
import { DashboardGetLayoutItemsService } from './application/get/dashboard-get-layout-items.service.js';

// 4 - import handlers
import { DashboardCreateLayoutItemHandler } from './application/create/dashboard-create-layout-item.handler.js';

// 5 - export services (only those reused by save-my-layout)
export {
  DashboardCreateLayoutItemService,
  DashboardDeleteLayoutItemByIdService,
  DashboardFindLayoutItemByIdService,
  DashboardGetLayoutItemsService,
};

// 6 - export handlers (create is reused by save-my-layout to run @ApplySchema/@Sanitize/@EmitEvent per item)
export { DashboardCreateLayoutItemHandler };

export const DashboardLayoutItemHandlers = [DashboardCreateLayoutItemHandler];

export const DashboardLayoutItemServices = [
  DashboardCreateLayoutItemService,
  DashboardGetLayoutItemsService,
  DashboardFindLayoutItemByIdService,
  DashboardDeleteLayoutItemByIdService,
];
