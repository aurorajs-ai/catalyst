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
        loadChildren: () => import('./bounded-contexts/hub/hub.routes').then((m) => m.hubRoutes),
      },
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./bounded-contexts/dashboard/dashboard.routes').then((m) => m.dashboardRoutes),
      },
      {
        path: 'iam',
        loadChildren: () => import('./bounded-contexts/iam/iam.routes').then((m) => m.iamRoutes),
      },
      {
        path: 'o-auth',
        loadChildren: () =>
          import('./bounded-contexts/o-auth/o-auth.routes').then((m) => m.oAuthRoutes),
      },
      {
        path: 'northwind',
        loadChildren: () =>
          import('./bounded-contexts/northwind/northwind.routes').then((m) => m.northwindRoutes),
      },
      {
        path: 'sap-integration',
        loadChildren: () =>
          import('./bounded-contexts/sap-integration/sap-integration.routes').then(
            (m) => m.sapIntegrationRoutes,
          ),
      },
      {
        path: 'queue-manager',
        loadChildren: () =>
          import('./bounded-contexts/queue-manager/queue-manager.routes').then(
            (m) => m.queueManagerRoutes,
          ),
      },
      {
        path: 'tools',
        loadChildren: () =>
          import('./bounded-contexts/tools/tools.routes').then((m) => m.toolsRoutes),
      },
      {
        path: 'reporting',
        loadChildren: () =>
          import('./bounded-contexts/reporting/reporting.routes').then((m) => m.reportingRoutes),
      },
      {
        // More specific path listed BEFORE the generic 'gap-finder' route below so it is matched
        // deterministically (not relying on router backtracking into a lazy-loaded sibling).
        path: 'gap-finder/workbench',
        loadChildren: () =>
          import('./bounded-contexts/gap-finder/workbench/workbench.routes').then(
            (m) => m.gapFinderWorkbenchRoutes,
          ),
      },
      {
        path: 'gap-finder',
        loadChildren: () =>
          import('./bounded-contexts/gap-finder/gap-finder.routes').then((m) => m.gapFinderRoutes),
      },
      {
        path: 'business-partner-portal',
        loadChildren: () =>
          import('./bounded-contexts/business-partner-portal/business-partner-portal.routes').then(
            (m) => m.businessPartnerPortalRoutes,
          ),
      },
    ],
  },
] satisfies Routes;
