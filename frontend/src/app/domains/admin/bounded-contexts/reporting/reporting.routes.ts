import type { Routes } from '@angular/router';

export const reportingRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./report-catalog/report-catalog.component').then((m) => m.ReportCatalogComponent),
  },
];
