/**
 * OAuth bounded-context widget registry.
 *
 * Each widget is registered via the typed factory (`defineStatWidget` /
 * `defineChartWidget` / `defineTableWidget`) and exposed as `provideWidget(...)`
 * entries. Spread `oAuthWidgetProviders` in the oAuth providers array — same
 * pattern as `iamWidgetProviders` in `iam/widgets/iam.widgets.ts`.
 *
 * Widgets declared here:
 *   - `oAuth.activeTokens.stat`          — stat-tile: total issued access tokens (RefreshableWidget)
 *   - `oAuth.clientsByGrantType.chart`   — bar chart: OAuth client distribution by grant type
 *   - `oAuth.recentAccessTokens.table`   — table: latest 10 access tokens with status and expiry
 *
 * Icons are SVGs served from a CDN (Iconify) via `iconUrl`, NOT `@ng-icons` imports —
 * the catalog renders them with an `<img>`, so a BC adds widgets without registering
 * icon symbols. A `?color=` keeps each glyph visible on both light and dark surfaces.
 *
 * Permission gates:
 *   - `oAuth.accessToken.get` — the exact @Auth string on OAuthPaginateAccessTokensResolver
 *     and OAuthGetAccessTokensResolver (used by widgets 1 and 3).
 *   - `oAuth.client.get`      — the exact @Auth string on OAuthPaginateClientsResolver
 *     and OAuthGetClientsResolver (used by widget 2).
 * This ensures that widget visibility always coincides with data-access permission,
 * so an account can never see a widget whose underlying query would return 403.
 */
import type { ChartSeries, TableColumnDef } from '@aurora';
import {
  defineChartWidget,
  defineStatWidget,
  defineTableWidget,
  provideWidget,
  WIDGET_CATEGORY,
} from '@aurora';
import gql from 'graphql-tag';
import { paginationQuery } from '../access-token/data-access';

// ── Stat data source ──────────────────────────────────────────────────────────

/**
 * Maps the raw paginate response to the total access-token count.
 * The paginate query returns `{ pagination: { total, rows, count } }`.
 *
 * TODO(widget-count-followup): `paginate(limit:0)` is a server-side COUNT (0 rows shipped, just
 * the total) — correct and cheap, but semantically it should be the explicit `count` operation.
 * `count` is excluded for this aggregate; enabling it needs `catalyst generate` over a backend that
 * currently drifts from its YAML. Deferred to a dedicated change that reconciles the drift first,
 * then switches this source to `count` and its widget `permission` to the count @Auth.
 */
function mapPaginationToTotal(raw: unknown): number {
  const data = raw as { pagination?: { total?: number } };
  return data?.pagination?.total ?? 0;
}

// ── Chart data source ─────────────────────────────────────────────────────────

/**
 * Lightweight query: fetch only `id` and `grantType` for all clients so we can
 * group by grant type client-side without a server-side group-by endpoint.
 * Uses `limit: 10_000` — clients is a bounded-size admin entity.
 */
const clientGrantTypesQuery = gql`
  query OAuthGetClientGrantTypes($query: QueryStatement, $constraint: QueryStatement) {
    objects: oAuthGetClients(query: $query, constraint: $constraint) {
      id
      grantType
    }
  }
`;

interface ClientGrantTypeItem {
  id: string;
  grantType: string;
}

/**
 * Maps the raw oAuthGetClients response to a `ChartSeries[]` bar series.
 *
 * Counts occurrences of each `grantType` value and produces one named data-point
 * per grant type. The stable `localeCompare` sort ensures each type always occupies
 * the same palette slot across refreshes (ECharts assigns colors by position).
 */
function mapClientsToBarSeries(raw: unknown): ChartSeries[] {
  const data = raw as { objects?: ClientGrantTypeItem[] };
  const clients = data?.objects ?? [];

  const counts = clients.reduce<Record<string, number>>((acc, client) => {
    const key = client.grantType ?? 'UNKNOWN';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const sortedData = Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => ({ name, value }));

  return [{ data: sortedData }];
}

// ── Table data source ─────────────────────────────────────────────────────────

/**
 * Targeted query: fetch only the fields needed by the recent-tokens table.
 * Ordered by `createdAt_DESC` so the latest tokens appear first.
 */
const accessTokenRecentQuery = gql`
  query OAuthGetRecentAccessTokens($query: QueryStatement, $constraint: QueryStatement) {
    objects: oAuthGetAccessTokens(query: $query, constraint: $constraint) {
      id
      token
      isRevoked
      expiresAt
      createdAt
    }
  }
`;

interface AccessTokenRow {
  id: string;
  token: string;
  isRevoked: boolean;
  expiresAt: string;
  createdAt: string;
}

/**
 * Maps the raw oAuthGetAccessTokens response to a flat row array for the table
 * archetype. Each row is cast to `Record<string, unknown>` as required by
 * `defineTableWidget`.
 */
function mapAccessTokensToRows(raw: unknown): Record<string, unknown>[] {
  const data = raw as { objects?: AccessTokenRow[] };
  return (data?.objects ?? []) as unknown as Record<string, unknown>[];
}

// ── Column definitions ────────────────────────────────────────────────────────

const accessTokenColumns: TableColumnDef[] = [
  { key: 'token', header: 'Token' },
  { key: 'isRevoked', header: 'Revoked' },
  { key: 'expiresAt', header: 'Expires At' },
];

// ── Widget definitions ────────────────────────────────────────────────────────

export const oAuthWidgetProviders = [
  provideWidget(
    defineStatWidget({
      id: 'oAuth.activeTokens.stat',
      translation: 'dashboard.widgets.oAuth.IssuedTokensStat',
      description: 'dashboard.widgets.oAuth.IssuedTokensStatDescription',
      iconUrl: 'https://api.iconify.design/lucide/key-round.svg?color=%2310b981',
      permission: 'oAuth.accessToken.get',
      category: WIDGET_CATEGORY.KPIS,
      span: {
        minCols: 3,
        maxCols: 6,
        minRows: 2,
        maxRows: 4,
        defaultCols: 3,
        defaultRows: 2,
      },
      format: 'compact',
      source: {
        kind: 'graphql',
        document: paginationQuery,
        variables: { query: { offset: 0, limit: 0 } },
        map: mapPaginationToTotal,
        fetchPolicy: 'network-only',
      },
    }),
  ),
  provideWidget(
    defineChartWidget({
      id: 'oAuth.clientsByGrantType.chart',
      translation: 'dashboard.widgets.oAuth.ClientsByGrantTypeChart',
      description: 'dashboard.widgets.oAuth.ClientsByGrantTypeChartDescription',
      iconUrl: 'https://api.iconify.design/lucide/chart-bar.svg?color=%23f59e0b',
      permission: 'oAuth.client.get',
      category: WIDGET_CATEGORY.CHARTS,
      span: {
        minCols: 4,
        maxCols: 12,
        minRows: 4,
        maxRows: 8,
        defaultCols: 6,
        defaultRows: 5,
      },
      chartType: 'bar',
      source: {
        kind: 'graphql',
        document: clientGrantTypesQuery,
        variables: { query: { offset: 0, limit: 10_000 } },
        map: mapClientsToBarSeries,
        fetchPolicy: 'network-only',
      },
    }),
  ),
  provideWidget(
    defineTableWidget({
      id: 'oAuth.recentAccessTokens.table',
      translation: 'dashboard.widgets.oAuth.RecentAccessTokensTable',
      description: 'dashboard.widgets.oAuth.RecentAccessTokensTableDescription',
      iconUrl: 'https://api.iconify.design/lucide/clock.svg?color=%238b5cf6',
      permission: 'oAuth.accessToken.get',
      category: WIDGET_CATEGORY.TABLES,
      span: {
        minCols: 6,
        maxCols: 12,
        minRows: 4,
        maxRows: 8,
        defaultCols: 8,
        defaultRows: 5,
      },
      columns: accessTokenColumns,
      maxRows: 10,
      link: { route: '/o-auth/access-token', label: 'See all access tokens' },
      source: {
        kind: 'graphql',
        document: accessTokenRecentQuery,
        variables: { query: { offset: 0, limit: 10, order: [['createdAt', 'DESC']] } },
        map: mapAccessTokensToRows,
        fetchPolicy: 'network-only',
      },
    }),
  ),
];
