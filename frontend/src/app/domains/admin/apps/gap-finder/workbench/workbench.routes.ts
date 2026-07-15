/**
 * Routes for the gap-finder analyst workbench (design.md Decision 2). Mounted as a sibling of the
 * generated `gap-finder.routes.ts` — see `admin/routes.ts` for the mount point ('gap-finder/workbench').
 */
import type { Routes } from '@angular/router';
import { backtestingResolver } from './data-access/backtesting.resolver';
import { decisionsStudyResolver } from './data-access/decisions.resolver';
import { companiesSelectorResolver, evolutionResolver } from './data-access/evolution.resolver';
import { recentStudiesResolver, studyReportResolver } from './data-access/report.resolver';
import { triageResolver } from './features/triage/triage.resolver';

export const gapFinderWorkbenchRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'backtesting' },
  {
    // V1 "Bandeja de triaje" (add-gap-finder-triage-view) — the analyst's inbox of captured
    // ideas; the resolver pre-loads the first page of derived triage rows.
    path: 'triage',
    loadComponent: () => import('./features/triage/triage.page'),
    resolve: { pagination: triageResolver },
  },
  {
    // V2 "Lanzar estudio" (add-gap-finder-study-pipeline) — a form view, no resolver: the form
    // itself drives ticker validation/peers-preview/launch, there is no route data to pre-load.
    // Reads optional `?ticker=<T>&origin=IDEA` query params (V1 «Estudiar» cross-link).
    path: 'launch',
    loadComponent: () => import('./features/launch/launch.page'),
  },
  {
    path: 'backtesting',
    loadComponent: () => import('./features/backtesting/backtesting.page'),
    resolve: { backtestRuns: backtestingResolver },
  },
  {
    // Recent-studies selector — the honest entry point. Listed BEFORE `report/:id` so the empty
    // path matches the selector, not a study with id "".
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
  {
    // V5 "Decisiones y watchlist" (add-gap-finder-decisions-watchlist, design D1) — bare route:
    // DecisionFlow replaced by a hint, watchlist + positions still render. No resolver: the
    // surveillance snapshot is fetched (and refetched after every action) by the page itself.
    path: 'decisions',
    pathMatch: 'full',
    loadComponent: () => import('./features/decisions/decisions.page'),
  },
  {
    // V5 with study context (V3 «Decidir» cross-link) — the resolver pre-loads the study so the
    // DecisionFlow renders anchored to it (selector-before-detail pattern, like report/evolution).
    path: 'decisions/:studyId',
    loadComponent: () => import('./features/decisions/decisions.page'),
    resolve: { study: decisionsStudyResolver },
  },
  {
    // Company selector for V4 (design.md Decision 1) — listed BEFORE `evolution/:companyId` so the
    // empty path matches the selector, not a company with id "".
    path: 'evolution',
    pathMatch: 'full',
    loadComponent: () => import('./features/evolution-selector/evolution-selector.page'),
    resolve: { companies: companiesSelectorResolver },
  },
  {
    path: 'evolution/:companyId',
    loadComponent: () => import('./features/evolution/evolution.page'),
    resolve: { data: evolutionResolver },
  },
  {
    // V6 "Post-mortem" (add-gap-finder-postmortem-review, design D7) — an aggregated data view, no
    // `:id` selector: no resolver, the page fetches `gapFinderPostMortem` itself (network-only,
    // like `decisions.page.ts`'s surveillance snapshot).
    path: 'postmortem',
    loadComponent: () => import('./features/postmortem/postmortem.page'),
  },
  {
    // V8 "Salud del sistema" (add-gap-finder-system-health, design D5/D8) — an aggregated data
    // view, no `:id` selector: no resolver, the page fetches `gapFinderSystemHealth` itself
    // (network-only — a cached health snapshot would lie).
    path: 'health',
    loadComponent: () => import('./features/health/health.page'),
  },
  {
    // V7 "Costes de IA" (add-gap-finder-ai-costs-view, design D11) — closes the program 9/9. An
    // aggregated data view, no `:id` selector: no resolver, the page fetches `gapFinderAiCosts`
    // itself (network-only — a cached cost snapshot would lie, design D10).
    path: 'ai-costs',
    loadComponent: () => import('./features/ai-costs/ai-costs.page'),
  },
];
