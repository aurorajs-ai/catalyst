/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED — the only public transports are my-layout (query) and save-my-layout
 * (mutation), both scoped to the @CurrentAccount() principal. Every generic find/get/paginate/
 * delete transport is suppressed for security (IDOR hardening, see layout.module.yaml
 * excludedFiles). Re-apply this pruned surface after regen.
 */
// 1 - export DTOs
export { DashboardLayoutDto } from './dto/dashboard-layout.dto.js';

// 2 - export controllers
export { DashboardMyLayoutLayoutController, DashboardSaveMyLayoutLayoutController };

// 3 - export resolvers
export { DashboardMyLayoutLayoutResolver, DashboardSaveMyLayoutLayoutResolver };

// 4 - import controllers
import { DashboardMyLayoutLayoutController } from './controllers/dashboard-my-layout-layout.controller.js';
import { DashboardSaveMyLayoutLayoutController } from './controllers/dashboard-save-my-layout-layout.controller.js';

// 5 - import resolvers
import { DashboardMyLayoutLayoutResolver } from './resolvers/dashboard-my-layout-layout.resolver.js';
import { DashboardSaveMyLayoutLayoutResolver } from './resolvers/dashboard-save-my-layout-layout.resolver.js';

export const DashboardLayoutApiControllers = [
  DashboardMyLayoutLayoutController,
  DashboardSaveMyLayoutLayoutController,
];

export const DashboardLayoutApiResolvers = [
  DashboardMyLayoutLayoutResolver,
  DashboardSaveMyLayoutLayoutResolver,
];
