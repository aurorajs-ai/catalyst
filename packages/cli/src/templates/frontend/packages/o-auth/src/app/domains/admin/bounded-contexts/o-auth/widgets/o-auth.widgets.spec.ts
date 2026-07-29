/**
 * Tests for `oAuthWidgetProviders` registration (task 4.3).
 *
 * Scenarios tested:
 *   1. All three oAuth validation widgets are registered in the AURORA_WIDGET multi-token.
 *   2. All widgets appear in the catalog when the account holds their real permissions.
 *   3. All widgets are hidden when the permission is absent (readiness gate).
 *   4. All widgets are archetype-backed (inputs present, correct archetype shape).
 *
 * Permission gates verified against backend resolvers:
 *   - `oAuth.accessToken.get` — @Auth on OAuthPaginateAccessTokensResolver and OAuthGetAccessTokensResolver
 *   - `oAuth.client.get`      — @Auth on OAuthPaginateClientsResolver and OAuthGetClientsResolver
 *
 * Strategy: inject AURORA_WIDGET in a minimal TestBed wired with oAuthWidgetProviders;
 * run filterWidgets to mirror catalog logic. No component rendering needed.
 */
import '@angular/compiler';
import { inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AURORA_WIDGET, filterWidgets } from '@aurora';
import { oAuthWidgetProviders } from './o-auth.widgets';

// ── oAuth permission gates ────────────────────────────────────────────────────

/**
 * The real permission strings from the backend resolvers:
 *   @Auth('oAuth.accessToken.get') — OAuthPaginateAccessTokensResolver, OAuthGetAccessTokensResolver
 *   @Auth('oAuth.client.get')      — OAuthPaginateClientsResolver, OAuthGetClientsResolver
 * Widget visibility must match data-access permission to avoid a 403 on load.
 */
const OAUTH_ACCESS_TOKEN_PERMISSION = 'oAuth.accessToken.get';
const OAUTH_CLIENT_PERMISSION = 'oAuth.client.get';

// ── Helper: collect the flat widget array from the token ─────────────────────

function collectWidgets() {
  return TestBed.runInInjectionContext(() => inject(AURORA_WIDGET, { optional: true }) ?? []);
}

// ── Setup ─────────────────────────────────────────────────────────────────────

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...oAuthWidgetProviders] });
});

// ── 1. Registration: all three widgets present in the token ───────────────────

describe('oAuthWidgetProviders — widget registration', () => {
  it('registers oAuth.activeTokens.stat in AURORA_WIDGET', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'oAuth.activeTokens.stat');

    // If provideWidget were not called for this id, stat would be undefined → FAILS.
    expect(stat).toBeDefined();
  });

  it('registers oAuth.clientsByGrantType.chart in AURORA_WIDGET', () => {
    const widgets = collectWidgets();
    const chart = widgets.find((w) => w.id === 'oAuth.clientsByGrantType.chart');

    // If provideWidget were not called for this id, chart would be undefined → FAILS.
    expect(chart).toBeDefined();
  });

  it('registers oAuth.recentAccessTokens.table in AURORA_WIDGET', () => {
    const widgets = collectWidgets();
    const table = widgets.find((w) => w.id === 'oAuth.recentAccessTokens.table');

    // If provideWidget were not called for this id, table would be undefined → FAILS.
    expect(table).toBeDefined();
  });

  it('registers exactly three oAuth widgets', () => {
    const widgets = collectWidgets();
    const oAuthWidgets = widgets.filter((w) => w.id.startsWith('oAuth.'));

    // Adding or removing a widget without updating this test breaks the count → FAILS.
    expect(oAuthWidgets).toHaveLength(3);
  });
});

// ── 2. Widget metadata ────────────────────────────────────────────────────────

describe('oAuthWidgetProviders — widget metadata', () => {
  it('oAuth.activeTokens.stat icon is a CDN (Iconify) key-round SVG', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'oAuth.activeTokens.stat')!;

    // Icons come from a CDN via iconUrl (no @ng-icons import) → FAILS if reverted to a name.
    expect(stat.iconUrl).toContain('api.iconify.design');
    expect(stat.iconUrl).toContain('lucide/key-round');
    // Category drives the catalog tab; description drives the card copy → FAIL if dropped/mis-set.
    expect(stat.category).toBe('kpis');
    expect(stat.description).toBe('dashboard.widgets.oAuth.IssuedTokensStatDescription');
  });

  it('oAuth.clientsByGrantType.chart icon is a CDN (Iconify) chart-bar SVG', () => {
    const widgets = collectWidgets();
    const chart = widgets.find((w) => w.id === 'oAuth.clientsByGrantType.chart')!;

    expect(chart.iconUrl).toContain('api.iconify.design');
    expect(chart.iconUrl).toContain('lucide/chart-bar');
    expect(chart.category).toBe('charts');
    expect(chart.description).toBe('dashboard.widgets.oAuth.ClientsByGrantTypeChartDescription');
  });

  it('oAuth.recentAccessTokens.table icon is a CDN (Iconify) clock SVG', () => {
    const widgets = collectWidgets();
    const table = widgets.find((w) => w.id === 'oAuth.recentAccessTokens.table')!;

    expect(table.iconUrl).toContain('api.iconify.design');
    expect(table.iconUrl).toContain('lucide/clock');
    expect(table.category).toBe('tables');
    expect(table.description).toBe('dashboard.widgets.oAuth.RecentAccessTokensTableDescription');
  });

  it('oAuth.activeTokens.stat gates on oAuth.accessToken.get (matches OAuthPaginateAccessTokensResolver @Auth)', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'oAuth.activeTokens.stat')!;

    // OAuthPaginateAccessTokensResolver uses @Auth('oAuth.accessToken.get').
    // If the gate uses a different string, widget is visible but data returns 403.
    expect(stat.permission).toBe(OAUTH_ACCESS_TOKEN_PERMISSION);
  });

  it('oAuth.clientsByGrantType.chart gates on oAuth.client.get (matches OAuthGetClientsResolver @Auth)', () => {
    const widgets = collectWidgets();
    const chart = widgets.find((w) => w.id === 'oAuth.clientsByGrantType.chart')!;

    // OAuthGetClientsResolver uses @Auth('oAuth.client.get').
    // If the gate uses a different string, widget is visible but data returns 403.
    expect(chart.permission).toBe(OAUTH_CLIENT_PERMISSION);
  });

  it('oAuth.recentAccessTokens.table gates on oAuth.accessToken.get (matches OAuthGetAccessTokensResolver @Auth)', () => {
    const widgets = collectWidgets();
    const table = widgets.find((w) => w.id === 'oAuth.recentAccessTokens.table')!;

    // OAuthGetAccessTokensResolver uses @Auth('oAuth.accessToken.get').
    // If the gate uses a different string, widget is visible but data returns 403.
    expect(table.permission).toBe(OAUTH_ACCESS_TOKEN_PERMISSION);
  });

  it('all three oAuth widgets provide a component factory', async () => {
    const widgets = collectWidgets();
    const oAuthWidgets = widgets.filter((w) => w.id.startsWith('oAuth.'));

    // Factory must be a function returning a Promise.
    // Await the lazy import so the dynamic chunk settles within the test lifecycle.
    // A floating component() import that resolves AFTER teardown corrupts the next
    // file's worker (EnvironmentTeardownError). The archetype specs await for the
    // same reason — see stat/chart/table-widget.spec.ts.
    for (const w of oAuthWidgets) {
      expect(typeof w.component).toBe('function');
      const loaded = w.component();
      expect(loaded).toBeInstanceOf(Promise);
      await loaded;
    }
  });
});

// ── 3b. Recent-tokens query shape (Aurora Query DSL) ─────────────────────────

describe('oAuthWidgetProviders — recent tokens query shape (DSL)', () => {
  it('orders the recent access tokens by createdAt desc in the DSL order shape', () => {
    const widgets = collectWidgets();
    const table = widgets.find((w) => w.id === 'oAuth.recentAccessTokens.table')!;
    const source = table.inputs!['source'] as {
      variables?: { query?: unknown };
    };

    // Exact canonical Aurora Query DSL statement: order is `[{ field, dir }]` —
    // a regression to the Sequelize array form (`[['createdAt','DESC']]`) FAILS
    // this deep-equal.
    expect(source.variables?.query).toEqual({
      offset: 0,
      limit: 10,
      order: [{ field: 'createdAt', dir: 'desc' }],
    });
  });
});

// ── 4. Archetype shape ────────────────────────────────────────────────────────

describe('oAuthWidgetProviders — archetype shape', () => {
  it('oAuth.activeTokens.stat is backed by a graphql data source (defineStatWidget)', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'oAuth.activeTokens.stat')!;

    // Archetype-backed widgets have inputs; bespoke ones do not.
    expect(stat.inputs).toBeDefined();

    // The data source must be the declarative graphql kind — not an observable escape hatch.
    const source = stat.inputs!['source'] as { kind: string } | undefined;
    expect(source?.kind).toBe('graphql');
  });

  it('oAuth.activeTokens.stat uses compact format (count fits compact KPI display)', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'oAuth.activeTokens.stat')!;

    // Large token counts (e.g. 12 400) display as "12.4K" — compact suits a KPI tile.
    const format = stat.inputs!['format'] as string | undefined;
    expect(format).toBe('compact');
  });

  it('oAuth.clientsByGrantType.chart is backed by a graphql data source (defineChartWidget)', () => {
    const widgets = collectWidgets();
    const chart = widgets.find((w) => w.id === 'oAuth.clientsByGrantType.chart')!;

    // Archetype-backed widgets have inputs.
    expect(chart.inputs).toBeDefined();

    const source = chart.inputs!['source'] as { kind: string } | undefined;
    expect(source?.kind).toBe('graphql');
  });

  it('oAuth.clientsByGrantType.chart uses bar chart type (distribution over categorical grant types)', () => {
    const widgets = collectWidgets();
    const chart = widgets.find((w) => w.id === 'oAuth.clientsByGrantType.chart')!;

    // Chart type must be 'bar' — this is a categorical distribution, not a proportion view.
    const chartType = chart.inputs!['chartType'] as string | undefined;
    expect(chartType).toBe('bar');
  });

  it('oAuth.recentAccessTokens.table is backed by a graphql data source (defineTableWidget)', () => {
    const widgets = collectWidgets();
    const table = widgets.find((w) => w.id === 'oAuth.recentAccessTokens.table')!;

    // Archetype-backed widgets have inputs.
    expect(table.inputs).toBeDefined();

    const source = table.inputs!['source'] as { kind: string } | undefined;
    expect(source?.kind).toBe('graphql');
  });

  it('oAuth.recentAccessTokens.table exposes column definitions', () => {
    const widgets = collectWidgets();
    const table = widgets.find((w) => w.id === 'oAuth.recentAccessTokens.table')!;

    // Columns must be an array — the table archetype renders them as header cells.
    const columns = table.inputs!['columns'];
    expect(Array.isArray(columns)).toBe(true);
  });

  it('oAuth.recentAccessTokens.table provides a drill-down link', () => {
    const widgets = collectWidgets();
    const table = widgets.find((w) => w.id === 'oAuth.recentAccessTokens.table')!;

    // The table archetype has no pagination; the link is the only navigation affordance.
    expect(table.link).toBeDefined();
  });
});

// ── 5. Stat data-source map: count scalar ────────────────────────────────────

describe('oAuthWidgetProviders — stat source map (count scalar)', () => {
  it('maps { count: 7 } to 7', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'oAuth.activeTokens.stat')!;
    const map = (stat.inputs!['source'] as { map: (r: unknown) => number }).map;

    // The stat source must read the scalar `count` field emitted by oAuthCountAccessToken.
    expect(map({ count: 7 })).toBe(7);
  });

  it('maps {} to 0 (null-safe: missing count)', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'oAuth.activeTokens.stat')!;
    const map = (stat.inputs!['source'] as { map: (r: unknown) => number }).map;

    // When the server returns no count field, default to 0 — never NaN or undefined.
    expect(map({})).toBe(0);
  });

  it('maps { count: null } to 0 (null-safe: explicit null)', () => {
    const widgets = collectWidgets();
    const stat = widgets.find((w) => w.id === 'oAuth.activeTokens.stat')!;
    const map = (stat.inputs!['source'] as { map: (r: unknown) => number }).map;

    // The count operation can return null (nullable Int in GraphQL) — must default to 0.
    expect(map({ count: null })).toBe(0);
  });
});

// ── 3. Catalog visibility via filterWidgets ───────────────────────────────────

describe('oAuthWidgetProviders — catalog visibility (filterWidgets)', () => {
  it('shows oAuth.activeTokens.stat when the account holds oAuth.accessToken.get', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [OAUTH_ACCESS_TOKEN_PERMISSION], true);
    const stat = visible.find((w) => w.id === 'oAuth.activeTokens.stat');

    // The stat widget uses oAuthPaginateAccessTokens → @Auth('oAuth.accessToken.get').
    expect(stat).toBeDefined();
  });

  it('shows oAuth.clientsByGrantType.chart when the account holds oAuth.client.get', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [OAUTH_CLIENT_PERMISSION], true);
    const chart = visible.find((w) => w.id === 'oAuth.clientsByGrantType.chart');

    // The chart widget uses oAuthGetClients → @Auth('oAuth.client.get').
    expect(chart).toBeDefined();
  });

  it('shows oAuth.recentAccessTokens.table when the account holds oAuth.accessToken.get', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [OAUTH_ACCESS_TOKEN_PERMISSION], true);
    const table = visible.find((w) => w.id === 'oAuth.recentAccessTokens.table');

    // The table widget uses oAuthGetAccessTokens → @Auth('oAuth.accessToken.get').
    expect(table).toBeDefined();
  });

  it('hides all three widgets when the permission is absent', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [], true);
    const oAuthVisible = visible.filter((w) => w.id.startsWith('oAuth.'));

    // If widgets had no permission gate, they would still appear → FAILS.
    expect(oAuthVisible).toHaveLength(0);
  });

  it('hides all three widgets while permissions are still loading', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets(
      [...widgets],
      [OAUTH_ACCESS_TOKEN_PERMISSION, OAUTH_CLIENT_PERMISSION],
      false,
    );
    const oAuthVisible = visible.filter((w) => w.id.startsWith('oAuth.'));

    // readiness gate must hold even when permissions are present but not loaded → FAILS.
    expect(oAuthVisible).toHaveLength(0);
  });
});
