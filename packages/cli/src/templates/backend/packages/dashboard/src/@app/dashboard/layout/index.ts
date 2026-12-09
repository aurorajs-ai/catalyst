/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED — the generic read/delete operations are suppressed for security
 * (IDOR hardening, see layout.module.yaml excludedFiles). Only the create + find SERVICES
 * survive because my-layout / save-my-layout reuse them; their handlers and generic
 * transports are gone. Re-apply this pruned surface after regen.
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { DashboardDrizzleLayoutRepository } from './infrastructure/drizzle/dashboard-drizzle-layout.repository.js';
export { dashboardLayoutTable } from './infrastructure/drizzle/dashboard-drizzle-layout.schema.js';

// 3 - import services (before their re-export: drizzle-kit's schema parser
//     rejects `export { X }` appearing before `import { X }`, even though ES
//     hoisting makes it legal — order matters for tooling, not for runtime)
import { DashboardCreateLayoutService } from './application/create/dashboard-create-layout.service.js';
import { DashboardFindLayoutService } from './application/find/dashboard-find-layout.service.js';

// 4 - import handlers
import { DashboardMyLayoutLayoutHandler } from './application/my-layout/dashboard-my-layout-layout.handler.js';
import { DashboardSaveMyLayoutLayoutHandler } from './application/save-my-layout/dashboard-save-my-layout-layout.handler.js';

// 5 - export services (only those reused by my-layout / save-my-layout)
export { DashboardCreateLayoutService, DashboardFindLayoutService };

// 6 - export handlers (only the principal-scoped custom endpoints)
export { DashboardMyLayoutLayoutHandler, DashboardSaveMyLayoutLayoutHandler };

export const DashboardLayoutHandlers = [
  DashboardMyLayoutLayoutHandler,
  DashboardSaveMyLayoutLayoutHandler,
];

export const DashboardLayoutServices = [DashboardCreateLayoutService, DashboardFindLayoutService];
