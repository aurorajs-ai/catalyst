import {
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  input,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';
import { merge } from 'rxjs';
import type { RefreshableWidget } from '../refreshable-widget';
import type { WidgetDataSource } from '../widget-data-source';
import { runWidgetDataSource, type WidgetDataSourceState } from '../widget-data-source-runner';
import { deriveScopes } from '../widget-scope-deriver';

// ─── TableColumnDef ───────────────────────────────────────────────────────────

export interface TableColumnDef {
  /** Property path used to read each row's cell value (e.g. `'name'`, `'status'`). */
  key: string;
  /**
   * Full i18n key for the column header (e.g. `'o-auth.access-token.Token'`).
   * The `table-widget` archetype resolves this key reactively at render time via
   * `TranslocoService` — the header always reflects the active language.
   * Must be a full key (scope included as the first dot-segment). Never pass a
   * literal display string; a leftover literal renders as an untranslated key.
   */
  header: string;
}

// ─── TableWidgetComponent ─────────────────────────────────────────────────────

/**
 * Archetype component for read-only top-N table widgets.
 *
 * Renders a plain HTML table showing up to `maxRows` rows from the data
 * source. No sort controls, filter inputs, pagination, or row-detail
 * affordances — this is intentionally a preview surface. The drill-down
 * link (full list) is rendered by the tile chrome via `AuroraWidgetDef.link`.
 *
 * Implements `RefreshableWidget` to support the tile chrome's refresh button.
 *
 * Column `header` values are treated as full Transloco i18n keys and resolved
 * reactively on every language change via `TranslocoService.selectTranslation`.
 * No scope is registered here — the dashboard page loads BC scopes on demand
 * (D3). The headers re-evaluate whenever `_langTick` changes.
 */
@Component({
  selector: 'aurora-table-widget',
  // h-full makes the host fill the tile's content area so the inner scroll wrapper
  // below has a bounded height (same h-full chain the chart widget relies on). Without
  // it the wrapper sizes to content and never scrolls, breaking the sticky header.
  host: { class: 'block h-full' },
  template: `
    @if (loading()) {
      <div class="animate-pulse space-y-1">
        @for (_ of skeletonRows; track $index) {
          <div class="bg-muted h-6 w-full rounded"></div>
        }
      </div>
    } @else if (error()) {
      <div
        data-testid="error-state"
        aria-live="polite"
        role="alert"
        class="text-destructive flex items-center gap-2 text-sm"
      >
        <span aria-hidden="true">⚠</span>
        <span>Failed to load widget data.</span>
      </div>
    } @else {
      <!-- The table owns its scroll container (both axes), bounded to h-full. The
           header sticks to THIS container's top edge — which has no padding — so rows
           can never bleed above it. The tile's own p-2 stays OUTSIDE this box, just
           framing the table and clipping any overflow. -->
      <div class="h-full overflow-auto">
        <table class="w-full text-sm">
          <thead>
            <tr>
              @for (col of columns(); track col.key) {
                <!-- sticky top-0 pins the header flush to the scroll container's top
                     while rows scroll under it; bg-card makes it opaque so rows don't
                     show through; z-10 keeps it above the body cells. -->
                <th
                  class="text-muted-foreground bg-card sticky top-0 z-10 border-b px-2 py-1 text-left font-medium"
                >
                  {{ translateHeader(col.header) }}
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track $index) {
              <tr class="border-b last:border-0">
                @for (col of columns(); track col.key) {
                  <td class="px-2 py-1">{{ cellDisplay(row[col.key]) }}</td>
                }
              </tr>
            }
            @if (rows().length === 0) {
              <tr>
                <td
                  class="text-muted-foreground px-2 py-4 text-center"
                  [attr.colspan]="columns().length"
                >
                  —
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class TableWidgetComponent implements OnInit, RefreshableWidget {
  // ─── Inputs ──────────────────────────────────────────────────────────────

  readonly source = input.required<WidgetDataSource<Record<string, unknown>[]>>();
  readonly columns = input.required<TableColumnDef[]>();
  readonly maxRows = input<number>(5);

  // ─── Private ─────────────────────────────────────────────────────────────

  private readonly _injector = inject(Injector);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _transloco = inject(TranslocoService);
  private readonly _state = signal<WidgetDataSourceState<Record<string, unknown>[]> | null>(null);

  /**
   * Incremented each time a new language's translations become available.
   * Reading it in `translateHeader` makes the template re-evaluate headers
   * whenever the language changes (RULE 3: use selectTranslation, not langChanges$).
   */
  private readonly _langTick = signal(0);

  /** Skeleton placeholder rows shown during loading. */
  readonly skeletonRows = Array.from({ length: 5 });

  // ─── Derived signals ─────────────────────────────────────────────────────

  readonly loading = computed(() => this._state()?.loading() ?? true);
  readonly error = computed(() => this._state()?.error() ?? null);

  /** The top-N slice of the data source's current value. */
  readonly rows = computed(() => (this._state()?.value() ?? []).slice(0, this.maxRows()));

  // ─── Lifecycle ───────────────────────────────────────────────────────────

  ngOnInit(): void {
    this._run();
    this._subscribeToLangChanges();
  }

  // ─── RefreshableWidget ───────────────────────────────────────────────────

  refresh(): void {
    this._run();
  }

  // ─── Template helpers ─────────────────────────────────────────────────────

  /**
   * Resolves a full i18n key to its translated text in the active language.
   * Reads `_langTick()` so Angular re-evaluates this call whenever the language
   * changes and new translations are available.
   * Falls back to the raw key string when the key is not found (prevents blank headers).
   */
  translateHeader(key: string): string {
    // Reading _langTick() establishes a reactive dependency so the template
    // re-evaluates this call after each language change.
    this._langTick();
    return this._transloco.translate(key);
  }

  /**
   * Formats a raw cell value for display in the table (W6c fix).
   * Converts booleans to Yes/No, null/undefined to '—', objects to their JSON
   * representation, and everything else to its string form.
   */
  cellDisplay(value: unknown): string {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  // ─── Private ─────────────────────────────────────────────────────────────

  private _run(): void {
    runInInjectionContext(this._injector, () => {
      this._state()?.unsubscribe();
      this._state.set(runWidgetDataSource(this.source()));
    });
  }

  /**
   * Subscribes to translation-ready events. Merges the global `selectTranslation()`
   * stream with a `selectTranslation(scope)` stream per BC scope the column headers
   * belong to (derived from the header keys via `deriveScopes`).
   *
   * The global stream fires on every lang change (after base translations load),
   * which is correct when no BC scope is in play. The per-scope streams fire when
   * the BC scope file for the new language is loaded — making the archetype more
   * targeted to its own scope while still working when only the global scope changes.
   *
   * Uses `selectTranslation` (not bare `langChanges$`) so we react only AFTER the
   * new-language JSON is fully loaded (RULE 3). Bumps `_langTick` so
   * `translateHeader()` re-runs in the template.
   */
  private _subscribeToLangChanges(): void {
    const headerKeys = this.columns().map((col) => col.header);
    const bcScopes = deriveScopes(headerKeys);

    const streams = [
      this._transloco.selectTranslation(),
      ...bcScopes.map((scope) => this._transloco.selectTranslation(scope)),
    ];

    merge(...streams)
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        this._langTick.update((tick) => tick + 1);
      });
  }
}
