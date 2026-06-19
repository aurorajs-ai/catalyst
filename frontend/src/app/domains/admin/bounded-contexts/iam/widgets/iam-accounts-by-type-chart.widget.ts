/**
 * IAM chart widget: "Distribución de cuentas por tipo"
 *
 * Renders a pie chart via `@aurora/components/chart` (the echarts facade)
 * showing the split between USER and SERVICE accounts.
 *
 * Registered via `provideWidget(...)` in `iam.widgets.ts`.
 * Permission gate: `iam.account.get` (matches the @Auth on iamGetAccounts).
 *
 * IMPORTANT: AuroraChart is imported via the deep barrel path
 * `@aurora/components/chart` — the eager components barrel explicitly excludes
 * it to keep the initial bundle clean (D5). This widget is lazy-loaded by the
 * dashboard, so the ~186 KB echarts chunk only enters routes that use it.
 */
import { Component, inject, Injector, OnInit, runInInjectionContext, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import type { EChartsCoreOption } from 'echarts/core';
import gql from 'graphql-tag';
import { finalize } from 'rxjs';
import { AuroraChart } from '../../../../../../@aurora/components/chart';

// ── GraphQL ───────────────────────────────────────────────────────────────────

/**
 * Lightweight query: fetch only `type` for all accounts so we can count
 * SERVICE vs USER client-side without a server-side group-by endpoint.
 */
const accountTypesQuery = gql`
  query IamGetAccountTypes($query: QueryStatement, $constraint: QueryStatement) {
    objects: iamGetAccounts(query: $query, constraint: $constraint) {
      id
      type
    }
  }
`;

// ── Types ─────────────────────────────────────────────────────────────────────

interface AccountTypeItem {
  id: string;
  type: string;
}

// ── Component ─────────────────────────────────────────────────────────────────

@Component({
  selector: 'iam-accounts-by-type-chart-widget',
  imports: [AuroraChart],
  host: { class: 'flex h-full flex-col p-4' },
  template: `
    @if (chartOptions()) {
      <aurora-chart
        class="block flex-1"
        [options]="chartOptions()!"
      />
    } @else {
      <div class="bg-muted mt-auto h-1 w-full animate-pulse rounded-full"></div>
    }
  `,
})
export default class IamAccountsByTypeChartWidget implements OnInit {
  // ── DI ────────────────────────────────────────────────────────────────────────
  private readonly apollo = inject(Apollo);
  private readonly injector = inject(Injector);

  // ── State ─────────────────────────────────────────────────────────────────────
  readonly chartOptions = signal<EChartsCoreOption | null>(null);
  readonly loading = signal<boolean>(false);

  // ── Lifecycle ─────────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._fetch();
  }

  // ── Private ───────────────────────────────────────────────────────────────────

  private _fetch(): void {
    this.loading.set(true);

    runInInjectionContext(this.injector, () => {
      this.apollo
        .query<{ objects: AccountTypeItem[] }>({
          query: accountTypesQuery,
          variables: { query: { offset: 0, limit: 10_000 } },
          fetchPolicy: 'network-only',
        })
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: (result) => {
            const accounts = result.data?.objects ?? [];
            this.chartOptions.set(this._buildChartOptions(accounts));
          },
        });
    });
  }

  private _buildChartOptions(accounts: AccountTypeItem[]): EChartsCoreOption {
    const counts = accounts.reduce<Record<string, number>>((acc, account) => {
      const key = account.type ?? 'UNKNOWN';
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});

    // Stable order so each type keeps the same palette slot across loads: echarts
    // assigns colors by position, and the reduce order depends on fetch order.
    const data = Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, value]) => ({ name, value }));

    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, type: 'scroll' },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          label: { show: false },
          emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
          data,
        },
      ],
    };
  }
}
