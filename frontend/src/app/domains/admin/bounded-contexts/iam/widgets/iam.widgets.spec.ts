/**
 * Tests for `iamWidgetProviders` registration (task 7.3).
 *
 * Scenarios tested:
 *   1. Both IAM reference widgets are registered in the AURORA_WIDGET multi-token.
 *   2. Both widgets appear in the catalog when the account holds their real permission.
 *   3. Both widgets are hidden when the permission is absent (readiness gate).
 *
 * W1-B fix: the backend resolvers IamPaginateAccounts and IamGetAccounts both use
 * @Auth('iam.account.get'), NOT 'iam.account.get.items'. The permission gate in
 * iam.widgets.ts and these tests must match the resolver's @Auth string so that widget
 * visibility always coincides with data-access permission.
 *
 * Strategy: inject AURORA_WIDGET in a minimal TestBed wired with iamWidgetProviders;
 * run filterWidgets to mirror catalog logic. No component rendering needed.
 */
import '@angular/compiler';
import { inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AURORA_WIDGET, filterWidgets } from '@aurora';
import { iamWidgetProviders } from './iam.widgets';

// ── IAM permission gate ───────────────────────────────────────────────────────

/**
 * The real permission string from the backend resolvers:
 *   @Auth('iam.account.get')  — used by both IamPaginateAccountsResolver and IamGetAccountsResolver.
 * Widget visibility must match data-access permission to avoid a 403 on load.
 */
const IAM_STAT_PERMISSION = 'iam.account.get';
const IAM_CHART_PERMISSION = 'iam.account.get';

// ── Helper: collect the flat widget array from the token ─────────────────────

function collectWidgets() {
  return TestBed.runInInjectionContext(() => inject(AURORA_WIDGET, { optional: true }) ?? []);
}

// ── Setup ─────────────────────────────────────────────────────────────────────

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...iamWidgetProviders] });
});

// ── 1. Registration: both widgets present in the token ────────────────────────

describe('iamWidgetProviders — widget registration', () => {
  it('registers iam.accounts.stat in AURORA_WIDGET', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'iam.accounts.stat');

    // If provideWidget were not called for this id, stat would be undefined → FAILS.
    expect(stat).toBeDefined();
  });

  it('registers iam.accounts.chart in AURORA_WIDGET', () => {
    const widgets = collectWidgets();
    const chart = widgets.find((w) => w.id === 'iam.accounts.chart');

    // If provideWidget were not called for this id, chart would be undefined → FAILS.
    expect(chart).toBeDefined();
  });

  it('registers exactly two IAM widgets', () => {
    const widgets = collectWidgets();
    const iamWidgets = widgets.filter((w) => w.id.startsWith('iam.'));

    // Adding or removing a widget without updating this test breaks the count → FAILS.
    expect(iamWidgets).toHaveLength(2);
  });
});

// ── 2. Widget metadata ────────────────────────────────────────────────────────

describe('iamWidgetProviders — widget metadata', () => {
  it('iam.accounts.stat icon is a CDN (Iconify) users SVG', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'iam.accounts.stat')!;

    // Icons come from a CDN via iconUrl (no @ng-icons import) → FAILS if reverted to a name.
    expect(stat.iconUrl).toContain('api.iconify.design');
    expect(stat.iconUrl).toContain('lucide/users');
    // Category drives the catalog tab; description drives the card copy → FAIL if dropped/mis-set.
    expect(stat.category).toBe('kpis');
    expect(stat.description).toBe('dashboard.widgets.iam.ActiveAccountsStatDescription');
  });

  it('iam.accounts.chart icon is a CDN (Iconify) pie-chart SVG', () => {
    const widgets = collectWidgets();
    const chart = widgets.find((w) => w.id === 'iam.accounts.chart')!;

    expect(chart.iconUrl).toContain('api.iconify.design');
    expect(chart.iconUrl).toContain('lucide/chart-pie');
    expect(chart.category).toBe('charts');
    expect(chart.description).toBe('dashboard.widgets.iam.AccountsByTypeChartDescription');
  });

  it('iam.accounts.stat gates on iam.account.get (matches IamPaginateAccountsResolver @Auth)', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'iam.accounts.stat')!;

    // IamPaginateAccountsResolver uses @Auth('iam.account.get').
    // If the gate uses a different string, widget is visible but data returns 403.
    expect(stat.permission).toBe(IAM_STAT_PERMISSION);
  });

  it('iam.accounts.chart gates on iam.account.get (matches IamGetAccountsResolver @Auth)', () => {
    const widgets = collectWidgets();
    const chart = widgets.find((w) => w.id === 'iam.accounts.chart')!;

    // IamGetAccountsResolver uses @Auth('iam.account.get').
    // If the gate uses a different string, widget is visible but data returns 403.
    expect(chart.permission).toBe(IAM_CHART_PERMISSION);
  });

  it('both widgets provide a lazy component factory', () => {
    const widgets = collectWidgets();
    const iamWidgets = widgets.filter((w) => w.id.startsWith('iam.'));

    // Factory must be a function returning a Promise; eager load would defeat the design.
    for (const w of iamWidgets) {
      expect(typeof w.component).toBe('function');
      expect(w.component()).toBeInstanceOf(Promise);
    }
  });
});

// ── 3. Catalog visibility via filterWidgets ───────────────────────────────────

describe('iamWidgetProviders — catalog visibility (filterWidgets)', () => {
  it('shows iam.accounts.stat when the account holds iam.account.get', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [IAM_STAT_PERMISSION], true);
    const stat = visible.find((w) => w.id === 'iam.accounts.stat');

    // The stat widget uses iamPaginateAccounts → @Auth('iam.account.get').
    expect(stat).toBeDefined();
  });

  it('shows iam.accounts.chart when the account holds iam.account.get', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [IAM_CHART_PERMISSION], true);
    const chart = visible.find((w) => w.id === 'iam.accounts.chart');

    // The chart widget uses iamGetAccounts → @Auth('iam.account.get').
    expect(chart).toBeDefined();
  });

  it('hides both widgets when the permission is absent', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [], true);
    const iamVisible = visible.filter((w) => w.id.startsWith('iam.'));

    // If widgets had no permission gate, they would still appear → FAILS.
    expect(iamVisible).toHaveLength(0);
  });

  it('hides both widgets while permissions are still loading', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [IAM_STAT_PERMISSION], false);
    const iamVisible = visible.filter((w) => w.id.startsWith('iam.'));

    // readiness gate must hold even when permission is present but not loaded → FAILS.
    expect(iamVisible).toHaveLength(0);
  });
});
