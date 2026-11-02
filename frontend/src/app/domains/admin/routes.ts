/**
 * @aurora-catalyst-generated
 * @source cliter/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { Routes } from '@angular/router';
import { authenticationGuard } from '@aurora';
import { projectRoutes } from '../../project.composition';

export default [
  {
    path: '',
    canActivate: [authenticationGuard],
    canActivateChild: [authenticationGuard],
    loadComponent: () => import('./layout/layout.component'),
    children: [
      // The project's routes come first, so one of them can claim '/' (a landing redirect).
      ...projectRoutes,
      // The scaffold ships a placeholder home page at '/'. Replace it by generating
      // your first bounded context with the Aurora Catalyst CLI.
      {
        path: '',
        loadComponent: () => import('./home/home.component'),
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
        path: 'iam',
        loadChildren: () => import('./apps/iam/iam.routes').then((m) => m.iamRoutes),
      },
      {
        path: 'o-auth',
        loadChildren: () => import('./apps/o-auth/o-auth.routes').then((m) => m.oAuthRoutes),
      },
      {
        path: 'automation',
        loadChildren: () =>
          import('./apps/automation/automation.routes').then((m) => m.automationRoutes),
      },
      {
        path: 'common',
        loadChildren: () => import('./apps/common/common.routes').then((m) => m.commonRoutes),
      },
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./apps/dashboard/dashboard.routes').then((m) => m.dashboardRoutes),
      },
      {
        path: 'fiscal',
        loadChildren: () => import('./apps/fiscal/fiscal.routes').then((m) => m.fiscalRoutes),
      },
      {
        path: 'hub',
        loadChildren: () => import('./apps/hub/hub.routes').then((m) => m.hubRoutes),
      },
      {
        path: 'production-planning',
        loadChildren: () =>
          import('./apps/production-planning/production-planning.routes').then(
            (m) => m.productionPlanningRoutes,
          ),
      },
      {
        path: 'reporting',
        loadChildren: () =>
          import('./apps/reporting/reporting.routes').then((m) => m.reportingRoutes),
      },
      {
        path: 'sap-integration',
        loadChildren: () =>
          import('./apps/sap-integration/sap-integration.routes').then(
            (m) => m.sapIntegrationRoutes,
          ),
      },
      {
        path: 'business-partner-portal',
        loadChildren: () =>
          import('./apps/business-partner-portal/business-partner-portal.routes').then(
            (m) => m.businessPartnerPortalRoutes,
          ),
      },
      {
        path: 'manual',
        loadComponent: () => import('../../../@aurora/modules/manual/manual.page'),
      },
      {
        path: 'manual/:chapterId',
        loadComponent: () => import('../../../@aurora/modules/manual/manual.page'),
      },
    ],
  },
] satisfies Routes;
