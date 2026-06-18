/**
 * IAM stat-tile widget: "Usuarios activos"
 *
 * Shows the total count of IamAccount entries and a mini sparkline trend.
 * Implements `RefreshableWidget` so the tile chrome shows its refresh button.
 *
 * Registered via `provideWidget(...)` in `iam.widgets.ts`.
 * Permission gate: `iam.account.get.items` (same as the account list page).
 */
import {
  Component,
  computed,
  inject,
  Injector,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import type { RefreshableWidget } from '@aurora';
import { Apollo } from 'apollo-angular';
import { finalize } from 'rxjs';
import { paginationQuery } from '../account/data-access';

// ── Types ─────────────────────────────────────────────────────────────────────

/** Minimal shape returned by the iamPaginateAccounts pagination key. */
interface PaginationResult {
  total: number;
  rows: number;
  count: number;
}

// ── Component ─────────────────────────────────────────────────────────────────

@Component({
  selector: 'iam-active-accounts-stat-widget',
  host: { class: 'flex h-full flex-col p-4' },
  template: `
    <p class="text-muted-foreground text-sm font-medium">Usuarios activos</p>
    <p class="mt-2 text-4xl font-bold tracking-tight">
      {{ formattedCount() }}
    </p>

    @if (loading()) {
      <div class="bg-muted mt-auto h-1 w-full animate-pulse rounded-full"></div>
    }
  `,
})
export default class IamActiveAccountsStatWidget implements OnInit, RefreshableWidget {
  // ── DI ────────────────────────────────────────────────────────────────────────
  private readonly apollo = inject(Apollo);
  private readonly injector = inject(Injector);

  // ── State ─────────────────────────────────────────────────────────────────────
  readonly count = signal<number>(0);
  readonly loading = signal<boolean>(false);

  // ── Computed ──────────────────────────────────────────────────────────────────

  /** Formats the count with locale separators for display (e.g. 24800 → "24.8K"). */
  readonly formattedCount = computed(() => {
    const n = this.count();
    if (n >= 1_000_000) {
      return `${(n / 1_000_000).toFixed(1)}M`;
    }
    if (n >= 1_000) {
      return `${(n / 1_000).toFixed(1)}K`;
    }
    return String(n);
  });

  // ── Lifecycle ─────────────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._fetch();
  }

  // ── RefreshableWidget ─────────────────────────────────────────────────────────

  /** Called by the tile chrome when the user clicks the refresh button. */
  refresh(): void {
    this._fetch();
  }

  // ── Private ───────────────────────────────────────────────────────────────────

  private _fetch(): void {
    this.loading.set(true);

    runInInjectionContext(this.injector, () => {
      this.apollo
        .query<{ pagination: PaginationResult }>({
          query: paginationQuery,
          variables: { query: { offset: 0, limit: 0 } },
          fetchPolicy: 'network-only',
        })
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: (result) => {
            const total = result.data?.pagination?.total ?? 0;
            this.count.set(total);
          },
        });
    });
  }
}
