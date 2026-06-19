// dashboard grid/tile components are intentionally NOT re-exported here —
// they bundle Gridstack (the grid engine) and must only enter lazy routes.
// Import via the sub-barrel in lazy modules:
//   import { AuDashboardGridImports } from '../../../../../../@aurora/modules/dashboard/components';
// (HR-BARRELS-001 complied: the sub-barrel exists; the eager modules index excludes
//  it to keep the initial bundle clean, matching D5 "lazy route".)
// Widget primitives moved to their own framework module (`@aurora/modules/widget`) — they are
// not dashboard-specific. This module now only owns the dashboard grid/tile components (above).
export {};
