import type { Routes } from '@angular/router';
import { permissionGuard } from '@aurora';
import { reportListResolver } from './report';
import { reportCategoryListResolver } from './report-category';

export const reportingRoutes: Routes = [
  {
    path: '',
    // End-user catalog permission (precedent: hub.launchpad.access); reporting.report.* is admin-only.
    canActivate: [permissionGuard('reporting.catalog.access')],
    loadComponent: () =>
      import('./report-catalog/report-catalog.component').then((m) => m.ReportCatalogComponent),
  },
  {
    path: 'report-category',
    loadComponent: () => import('./report-category/features/report-category-list.component'),
    resolve: { pagination: reportCategoryListResolver },
  },
  {
    path: 'report',
    loadComponent: () => import('./report/features/report-list.component'),
    resolve: { pagination: reportListResolver },
  },
];
