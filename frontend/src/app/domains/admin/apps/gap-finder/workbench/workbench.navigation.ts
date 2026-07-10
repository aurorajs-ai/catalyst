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
        title: 'Informe',
        translation: 'navigation.Report',
        url: '/gap-finder/workbench/report',
        icon: 'lucideFileChartColumn',
        permission: 'gapFinder.study.get',
      },
      {
        title: 'Backtesting',
        translation: 'navigation.Backtesting',
        url: '/gap-finder/workbench/backtesting',
        icon: 'lucideFlaskConical',
        permission: 'gapFinder.backtestRun.get',
      },
      {
        title: 'Evolución del ticker',
        translation: 'navigation.Evolution',
        url: '/gap-finder/workbench/evolution',
        icon: 'lucideChartLine',
        permission: 'gapFinder.company.get',
      },
    ],
  },
];
