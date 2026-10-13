import type { Routes } from '@angular/router';
import { reportListResolver } from './report';
import { reportCategoryListResolver } from './report-category';

export const reportingRoutes: Routes = [
  {
    path: '',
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
