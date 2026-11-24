import {
  DashboardDrizzleLayoutItemRepository,
  DashboardLayoutItemHandlers,
  DashboardLayoutItemServices,
} from './layout-item/index.js';
import {
  DashboardDrizzleLayoutRepository,
  DashboardLayoutHandlers,
  DashboardLayoutServices,
} from './layout/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard
 */
export const DashboardHandlers = [...DashboardLayoutHandlers, ...DashboardLayoutItemHandlers];
export const DashboardServices = [...DashboardLayoutServices, ...DashboardLayoutItemServices];
export const DashboardRepositories = [
  DashboardDrizzleLayoutRepository,
  DashboardDrizzleLayoutItemRepository,
];
