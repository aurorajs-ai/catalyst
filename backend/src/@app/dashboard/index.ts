import {
  DashboardLayoutHandlers,
  DashboardLayoutModel,
  DashboardLayoutServices,
  DashboardSequelizeLayoutRepository,
} from './layout';
import {
  DashboardLayoutItemHandlers,
  DashboardLayoutItemModel,
  DashboardLayoutItemServices,
  DashboardSequelizeLayoutItemRepository,
} from './layout-item';

/**
 * @aurora-catalyst-generated
 * @source cliter/dashboard
 */
export const DashboardHandlers = [...DashboardLayoutHandlers, ...DashboardLayoutItemHandlers];
export const DashboardServices = [...DashboardLayoutServices, ...DashboardLayoutItemServices];
export const DashboardModels = [DashboardLayoutModel, DashboardLayoutItemModel];
export const DashboardRepositories = [
  DashboardSequelizeLayoutRepository,
  DashboardSequelizeLayoutItemRepository,
];
