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

  // The workbench menu GROWS with each program change (Informe, Backtesting, Evolución,
  // Lanzar estudio, …), so this spec must not pin an exact child count — that assertion went
  // stale twice. It pins the invariants instead: every child is fully wired (translation,
  // /gap-finder/workbench/* url, permission) and the original Backtesting entry stays intact.
  it('every workbench child is fully wired and Backtesting remains present', () => {
    const projects = navigationData().projects;
    const workbenchGroup = projects.find(
      (item) => item.translation === 'navigation.ValuationGapFinder',
    );
    const items = workbenchGroup?.items ?? [];
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.translation).toMatch(/^navigation\./);
      expect(item.url).toMatch(/^\/gap-finder\/workbench\//);
      expect(item.permission).toMatch(/^gapFinder\./);
    }
    expect(items).toContainEqual(
      expect.objectContaining({
        translation: 'navigation.Backtesting',
        url: '/gap-finder/workbench/backtesting',
        permission: 'gapFinder.backtestRun.get',
      }),
    );
  });
});
