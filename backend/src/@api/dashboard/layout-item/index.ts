/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard/layout-item.aurora.yaml
 *
 * MANUALLY MAINTAINED — layout-item exposes NO public transports. It is only read/written
 * through the layout's principal-scoped my-layout / save-my-layout flow (IDOR hardening, see
 * layout-item.aurora.yaml excludedFiles). The controller/resolver arrays stay declared but
 * empty so dashboard.module.ts can keep spreading them. Re-apply after regen.
 */
// 1 - export DTOs
export { DashboardLayoutItemDto } from './dto/dashboard-layout-item.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {};

// 4 - import controllers

// 5 - import resolvers

export const DashboardLayoutItemApiControllers = [];

export const DashboardLayoutItemApiResolvers = [];
