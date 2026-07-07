/**
 * Routes for the gap-finder analyst workbench (design.md Decision 2). Mounted as a sibling of the
 * generated `gap-finder.routes.ts` — see `admin/routes.ts` for the mount point ('gap-finder/workbench').
 */
import type { Routes } from '@angular/router';
import { backtestingResolver } from './data-access/backtesting.resolver';

export const gapFinderWorkbenchRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'backtesting' },
  {
    path: 'backtesting',
    loadComponent: () => import('./features/backtesting/backtesting.page'),
    resolve: { backtestRuns: backtestingResolver },
  },
];
