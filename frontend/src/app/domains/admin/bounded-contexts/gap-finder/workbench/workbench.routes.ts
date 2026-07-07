/**
 * Routes for the gap-finder analyst workbench (design.md Decision 2). Mounted as a sibling of the
 * generated `gap-finder.routes.ts` — see `admin/routes.ts` for the mount point ('gap-finder/workbench').
 */
import type { Routes } from '@angular/router';
import { backtestingResolver } from './data-access/backtesting.resolver';
import { recentStudiesResolver, studyReportResolver } from './data-access/report.resolver';

export const gapFinderWorkbenchRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'backtesting' },
  {
    path: 'backtesting',
    loadComponent: () => import('./features/backtesting/backtesting.page'),
    resolve: { backtestRuns: backtestingResolver },
  },
  {
    // Recent-studies selector — the honest entry point (no V1/V2/V4 cross-navigation yet). Listed
    // BEFORE `report/:id` so the empty path matches the selector, not a study with id "".
    path: 'report',
    pathMatch: 'full',
    loadComponent: () => import('./features/report-selector/report-selector.page'),
    resolve: { studies: recentStudiesResolver },
  },
  {
    path: 'report/:id',
    loadComponent: () => import('./features/report/report.page'),
    resolve: { study: studyReportResolver },
  },
];
