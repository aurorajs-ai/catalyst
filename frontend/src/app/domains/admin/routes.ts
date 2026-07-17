import { Routes } from '@angular/router';
import { authenticationGuard } from '@aurora';

export default [
  {
    path: '',
    canActivate: [authenticationGuard],
    canActivateChild: [authenticationGuard],
    loadComponent: () => import('./layout/layout.component'),
    children: [
      // Hub launchpad is the default landing route for authenticated users (H0 decision: D2).
      // Redirects root to hub/launchpad so that the app launcher is the first thing they see.
      {
        path: '',
        redirectTo: 'hub/launchpad',
        pathMatch: 'full',
      },
      {
        path: 'hub',
        loadChildren: () => import('./apps/hub/hub.routes').then((m) => m.hubRoutes),
      },
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./apps/dashboard/dashboard.routes').then((m) => m.dashboardRoutes),
      },
      {
        path: 'iam',
        loadChildren: () => import('./apps/iam/iam.routes').then((m) => m.iamRoutes),
      },
      {
        path: 'o-auth',
        loadChildren: () => import('./apps/o-auth/o-auth.routes').then((m) => m.oAuthRoutes),
      },
      {
        path: 'northwind',
        loadChildren: () => import('./apps/northwind/northwind.routes').then((m) => m.northwindRoutes),
      },
      {
        path: 'sap-integration',
        loadChildren: () =>
          import('./apps/sap-integration/sap-integration.routes').then(
            (m) => m.sapIntegrationRoutes,
          ),
      },
      {
        path: 'queue-manager',
        loadChildren: () =>
          import('./apps/queue-manager/queue-manager.routes').then((m) => m.queueManagerRoutes),
      },
      {
        path: 'tools',
        loadChildren: () => import('./apps/tools/tools.routes').then((m) => m.toolsRoutes),
      },
      {
        path: 'reporting',
        loadChildren: () =>
          import('./apps/reporting/reporting.routes').then((m) => m.reportingRoutes),
      },
      {
        // More specific path listed BEFORE the generic 'gap-finder' route below so it is matched
        // deterministically (not relying on router backtracking into a lazy-loaded sibling).
        path: 'gap-finder/workbench',
        loadChildren: () =>
          import('./apps/gap-finder/workbench/workbench.routes').then(
            (m) => m.gapFinderWorkbenchRoutes,
          ),
      },
      {
        path: 'gap-finder',
        loadChildren: () =>
          import('./apps/gap-finder/gap-finder.routes').then((m) => m.gapFinderRoutes),
      },
      {
        path: 'business-partner-portal',
        loadChildren: () =>
          import('./apps/business-partner-portal/business-partner-portal.routes').then(
            (m) => m.businessPartnerPortalRoutes,
          ),
      },
      {
        path: 'production-planning',
        loadChildren: () =>
          import('./apps/production-planning/production-planning.routes').then(
            (m) => m.productionPlanningRoutes,
          ),
      },
      {
        path: 'common',
        loadChildren: () => import('./apps/common/common.routes').then((m) => m.commonRoutes),
      },
    ],
  },
] satisfies Routes;
