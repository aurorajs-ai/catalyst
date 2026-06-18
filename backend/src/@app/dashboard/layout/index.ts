/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout.aurora.yaml
 *
 * MANUALLY MAINTAINED — the generic read/delete operations are suppressed for security
 * (IDOR hardening, see layout.aurora.yaml excludedFiles). Only the create + find SERVICES
 * survive because my-layout / save-my-layout reuse them; their handlers and generic
 * transports are gone. Re-apply this pruned surface after regen.
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { DashboardLayoutModel } from './infrastructure/sequelize/dashboard-sequelize-layout.model';
export { DashboardSequelizeLayoutRepository } from './infrastructure/sequelize/dashboard-sequelize-layout.repository';

// 3 - export services (only those reused by my-layout / save-my-layout)
export { DashboardCreateLayoutService, DashboardFindLayoutService };

// 4 - export handlers (only the principal-scoped custom endpoints)
export { DashboardMyLayoutLayoutHandler, DashboardSaveMyLayoutLayoutHandler };

// 5 - import services
import { DashboardCreateLayoutService } from './application/create/dashboard-create-layout.service';
import { DashboardFindLayoutService } from './application/find/dashboard-find-layout.service';

// 6 - import handlers
import { DashboardMyLayoutLayoutHandler } from './application/my-layout/dashboard-my-layout-layout.handler';
import { DashboardSaveMyLayoutLayoutHandler } from './application/save-my-layout/dashboard-save-my-layout-layout.handler';

export const DashboardLayoutHandlers = [
  DashboardMyLayoutLayoutHandler,
  DashboardSaveMyLayoutLayoutHandler,
];

export const DashboardLayoutServices = [DashboardCreateLayoutService, DashboardFindLayoutService];
