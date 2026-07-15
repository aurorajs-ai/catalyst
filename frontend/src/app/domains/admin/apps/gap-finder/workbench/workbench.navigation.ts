/**
 * Hand-authored navigation for the gap-finder analyst workbench. Sibling of the GENERATED
 * `../gap-finder.navigation.ts` (flat 23-item CRUD menu) — this file is NOT touched by
 * `catalyst generate` (no `@aurora-catalyst-generated` header).
 *
 * `navigation-data.ts` composes THIS export (`gapFinderWorkbenchNavigation`) instead of the
 * generated `gapFinderNavigation` in the `projects` array, so only one "gap-finder" group
 * renders in the sidebar (design.md Decision 2). The 23 CRUD routes remain reachable by URL —
 * they are simply no longer listed in the menu.
 */
import type { NavItem } from '../../../layout/sidebar/types';

export const gapFinderWorkbenchNavigation: NavItem[] = [
  {
    title: 'Valuation Gap Finder',
    translation: 'navigation.ValuationGapFinder',
    url: '/gap-finder/workbench',
    icon: 'lucideFlaskConical',
    permission: 'gapFinder.access',
    items: [
      {
        // V1 "Bandeja de triaje" (add-gap-finder-triage-view, design D7) — the FIRST screen of
        // the analyst journey (triage feeds V2), listed first. Gated by the read permission of
        // the aggregate it lists (`investmentIdea.access`); discard/study reuse `.update`.
        title: 'Bandeja de triaje',
        translation: 'navigation.Triage',
        url: '/gap-finder/workbench/triage',
        icon: 'lucideInbox',
        permission: 'gapFinder.investmentIdea.access',
      },
      {
        // V2 "Lanzar estudio" (add-gap-finder-study-pipeline, design D8) — ordered before
        // "Informe" per the design, gated by the launch permission (the pipeline.access reads
        // are implicit to reaching the form; the nav gate is the write permission).
        title: 'Lanzar estudio',
        translation: 'navigation.Launch',
        url: '/gap-finder/workbench/launch',
        icon: 'lucideRocket',
        permission: 'gapFinder.pipeline.create',
      },
      {
        title: 'Informe',
        translation: 'navigation.Report',
        url: '/gap-finder/workbench/report',
        icon: 'lucideFileChartColumn',
        permission: 'gapFinder.study.get',
      },
      {
        // V5 "Decisiones y watchlist" (add-gap-finder-decisions-watchlist, design D7) — after
        // Informe (mockup order), gated by the new judgment read permission.
        title: 'Decisiones y watchlist',
        translation: 'navigation.DecisionsWatchlist',
        url: '/gap-finder/workbench/decisions',
        icon: 'lucideListChecks',
        permission: 'gapFinder.judgment.access',
      },
      {
        title: 'Backtesting',
        translation: 'navigation.Backtesting',
        url: '/gap-finder/workbench/backtesting',
        icon: 'lucideFlaskConical',
        permission: 'gapFinder.backtestRun.get',
      },
      {
        // V6 "Post-mortem" (add-gap-finder-postmortem-review, design D7) — after Backtesting per
        // the mockup order; reuses `gapFinder.judgment.access` (design D8, no new permission — the
        // query exposes data derived from the same aggregates V5 already protects).
        title: 'Post-mortem',
        translation: 'navigation.PostMortem',
        url: '/gap-finder/workbench/postmortem',
        icon: 'lucideTelescope',
        permission: 'gapFinder.judgment.access',
      },
      {
        title: 'Evolución del ticker',
        translation: 'navigation.Evolution',
        url: '/gap-finder/workbench/evolution',
        icon: 'lucideChartLine',
        permission: 'gapFinder.company.get',
      },
      {
        // V7 "Costes de IA" (add-gap-finder-ai-costs-view, design D11) — BEFORE "Salud del
        // sistema" per the design's ordering. Gated by the NEW read permission (design D8) — the
        // selector's write reuses the already-generated `gapFinder.aiTaskConfig.update`, not gated
        // here (the nav item only controls reaching the VIEW).
        title: 'Costes de IA',
        translation: 'navigation.AiCosts',
        url: '/gap-finder/workbench/ai-costs',
        icon: 'lucideCoins',
        permission: 'gapFinder.aiCosts.access',
      },
      {
        // V8 "Salud del sistema" (add-gap-finder-system-health, design D8) — last per the
        // handoff's implicit ordering (observability, not part of the analyst's core journey).
        // `lucideActivity` is already registered by the GENERATED `gapFinderIcons` (sentiment
        // snapshot's nav item uses the same icon) — no new entry needed in
        // `workbench-icons.providers.ts` (adding it there too would duplicate the key, TS2783).
        title: 'Salud del sistema',
        translation: 'navigation.SystemHealth',
        url: '/gap-finder/workbench/health',
        icon: 'lucideActivity',
        permission: 'gapFinder.health.access',
      },
    ],
  },
];
