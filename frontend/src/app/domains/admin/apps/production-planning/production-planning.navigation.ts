/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 * #region AI customizations
 * Hand-curated to replicate the legacy nav tree (dashboard, planner, headers,
 * events, master submenu). `production-order-position` and `equipment-format`
 * intentionally have NO nav entry (route-only, accessed via embedded grids) —
 * see production-planning-modules capability spec.
 * #endregion
 */
import type { NavItem } from '../../layout/sidebar/types';

export const productionPlanningNavigation: NavItem[] = [
  {
    title: 'ProductionPlanning',
    translation: 'navigation.ProductionPlanning',
    url: '/production-planning',
    icon: 'lucideFactory',
    permission: 'productionPlanning.access',
    items: [
      {
        title: 'ProductionDashboard',
        translation: 'navigation.ProductionDashboard',
        url: '/production-planning/production-dashboard',
        icon: 'lucideKanbanSquare',
        permission: 'productionPlanning.productionDashboard.access',
      },
      {
        title: 'Planner',
        translation: 'navigation.Planner',
        url: '/production-planning/planner',
        icon: 'lucideCalendarClock',
        permission: 'productionPlanning.planner.access',
      },
      {
        title: 'ProductionOrderHeaders',
        translation: 'navigation.ProductionOrderHeaders',
        url: '/production-planning/production-order-header',
        icon: 'lucideReceipt',
        permission: 'productionPlanning.productionOrderHeader.access',
      },
      {
        title: 'ProductionOrderPositionEvents',
        translation: 'navigation.ProductionOrderPositionEvents',
        url: '/production-planning/production-order-position-event',
        icon: 'lucideActivity',
        permission: 'productionPlanning.productionOrderPositionEvent.access',
      },
      {
        title: 'Master',
        translation: 'navigation.Master',
        url: '/production-planning/master',
        icon: 'lucideSettings',
        permission: 'productionPlanning.master.access',
        items: [
          {
            title: 'Equipments',
            translation: 'navigation.Equipments',
            url: '/production-planning/equipment',
            icon: 'lucideWrench',
            permission: 'productionPlanning.equipment.access',
          },
          {
            title: 'Products',
            translation: 'navigation.Products',
            url: '/production-planning/product',
            icon: 'lucidePackage',
            permission: 'productionPlanning.product.access',
          },
          {
            title: 'Processes',
            translation: 'navigation.Processes',
            url: '/production-planning/process',
            icon: 'lucideZap',
            permission: 'productionPlanning.process.access',
          },
          {
            title: 'Rooms',
            translation: 'navigation.Rooms',
            url: '/production-planning/room',
            icon: 'lucideDoorOpen',
            permission: 'productionPlanning.room.access',
          },
          {
            title: 'ProductionCenters',
            translation: 'navigation.ProductionCenters',
            url: '/production-planning/production-center',
            icon: 'lucideWarehouse',
            permission: 'productionPlanning.productionCenter.access',
          },
          {
            title: 'IssueTypes',
            translation: 'navigation.IssueTypes',
            url: '/production-planning/issue-type',
            icon: 'lucideTriangleAlert',
            permission: 'productionPlanning.issueType.access',
          },
        ],
      },
      {
        title: 'EquipmentFormats',
        translation: 'navigation.EquipmentFormats',
        url: '/production-planning/equipment-format',
        icon: 'lucideFilter',
        permission: 'productionPlanning.equipmentFormat.access',
      },
      {
        title: 'ProductionOrderPositions',
        translation: 'navigation.ProductionOrderPositions',
        url: '/production-planning/production-order-position',
        icon: 'lucideReceiptText',
        permission: 'productionPlanning.productionOrderPosition.access',
      },
    ],
  },
];
