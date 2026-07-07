/**
 * Test for the gap-finder navigation composition swap (proposal §What Changes, design.md
 * Decision 2 "Nav composition swap"). `navigationData().projects` must render the
 * hand-authored workbench navigation group ("Valuation Gap Finder") instead of the
 * generated flat CRUD navigation group ("GapFinder", 23 items) — otherwise both groups
 * would show up in the sidebar (or, if reverted, only the CRUD one).
 *
 * Must FAIL if the swap is reverted (i.e. `...gapFinderNavigation` is spread back in
 * instead of `...gapFinderWorkbenchNavigation`).
 */
import '@angular/compiler';
import { navigationData } from './navigation-data';

describe('navigationData — gap-finder workbench swap', () => {
  it('includes the workbench navigation group ("Valuation Gap Finder")', () => {
    const projects = navigationData().projects;
    const workbenchGroup = projects.find(
      (item) => item.translation === 'navigation.ValuationGapFinder',
    );
    expect(workbenchGroup).toBeDefined();
  });

  it('does NOT include the flat generated CRUD navigation group ("GapFinder")', () => {
    const projects = navigationData().projects;
    const crudGroup = projects.find((item) => item.translation === 'navigation.GapFinder');
    // If the swap were reverted (gapFinderNavigation spread back in), this would be defined → FAILS.
    expect(crudGroup).toBeUndefined();
  });

  it('the workbench group points at /gap-finder/workbench and gates on gapFinder.access', () => {
    const projects = navigationData().projects;
    const workbenchGroup = projects.find(
      (item) => item.translation === 'navigation.ValuationGapFinder',
    );
    expect(workbenchGroup?.url).toBe('/gap-finder/workbench');
    expect(workbenchGroup?.permission).toBe('gapFinder.access');
  });

  it('the workbench group has exactly one child: Backtesting, gated on gapFinder.backtestRun.get', () => {
    const projects = navigationData().projects;
    const workbenchGroup = projects.find(
      (item) => item.translation === 'navigation.ValuationGapFinder',
    );
    expect(workbenchGroup?.items).toHaveLength(1);
    expect(workbenchGroup?.items?.[0]).toMatchObject({
      translation: 'navigation.Backtesting',
      url: '/gap-finder/workbench/backtesting',
      permission: 'gapFinder.backtestRun.get',
    });
  });
});
