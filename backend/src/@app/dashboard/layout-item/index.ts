/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 *
 * MANUALLY MAINTAINED — layout-item has NO public surface; it is only read/written through
 * the layout's principal-scoped my-layout / save-my-layout flow (IDOR hardening, see
 * layout-item.aurora.yaml excludedFiles). Only the create handler/service plus the get,
 * find-by-id and delete-by-id SERVICES survive because save-my-layout reuses them (the
 * create handler calls find-by-id to return the hydrated item); every generic transport and
 * read handler is gone. Re-apply this pruned surface after regen.
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { DashboardLayoutItemModel } from './infrastructure/sequelize/dashboard-sequelize-layout-item.model';
export { DashboardSequelizeLayoutItemRepository } from './infrastructure/sequelize/dashboard-sequelize-layout-item.repository';

// 3 - export services (only those reused by save-my-layout)
export {
  DashboardCreateLayoutItemService,
  DashboardDeleteLayoutItemByIdService,
  DashboardFindLayoutItemByIdService,
  DashboardGetLayoutItemsService,
};

// 4 - export handlers (create is reused by save-my-layout to run @ApplySchema/@Sanitize/@EmitEvent per item)
export { DashboardCreateLayoutItemHandler };

// 5 - import services
import { DashboardCreateLayoutItemService } from './application/create/dashboard-create-layout-item.service';
import { DashboardDeleteLayoutItemByIdService } from './application/delete/dashboard-delete-layout-item-by-id.service';
import { DashboardFindLayoutItemByIdService } from './application/find/dashboard-find-layout-item-by-id.service';
import { DashboardGetLayoutItemsService } from './application/get/dashboard-get-layout-items.service';

// 6 - import handlers
import { DashboardCreateLayoutItemHandler } from './application/create/dashboard-create-layout-item.handler';

export const DashboardLayoutItemHandlers = [DashboardCreateLayoutItemHandler];

export const DashboardLayoutItemServices = [
  DashboardCreateLayoutItemService,
  DashboardDeleteLayoutItemByIdService,
  DashboardFindLayoutItemByIdService,
  DashboardGetLayoutItemsService,
];
