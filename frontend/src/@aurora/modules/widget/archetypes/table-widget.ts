import type { Type } from '@angular/core';
import {
  Component,
  computed,
  inject,
  Injector,
  input,
  OnInit,
  runInInjectionContext,
  signal,
} from '@angular/core';
import type { AuroraWidgetDef, AuroraWidgetLink, AuroraWidgetSpan } from '../aurora-widget-def';
import type { RefreshableWidget } from '../refreshable-widget';
import type { WidgetCategory } from '../widget-category';
import type { WidgetDataSource } from '../widget-data-source';
import { runWidgetDataSource, type WidgetDataSourceState } from '../widget-data-source-runner';

// ─── TableColumnDef ───────────────────────────────────────────────────────────

export interface TableColumnDef {
  /** Property path used to read each row's cell value (e.g. `'name'`, `'status'`). */
  key: string;
  /** Display text shown in the column header. */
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
 */
@Component({
  selector: 'aurora-table-widget',
  template: `
    @if (loading()) {
      <div class="animate-pulse space-y-1">
        @for (_ of skeletonRows; track $index) {
          <div class="bg-muted h-6 w-full rounded"></div>
        }
      </div>
    } @else {
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b">
              @for (col of columns(); track col.key) {
                <th class="text-muted-foreground px-2 py-1 text-left font-medium">
                  {{ col.header }}
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track $index) {
              <tr class="border-b last:border-0">
                @for (col of columns(); track col.key) {
                  <td class="px-2 py-1">{{ row[col.key] }}</td>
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
  private readonly _state = signal<WidgetDataSourceState<Record<string, unknown>[]> | null>(null);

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
  }

  // ─── RefreshableWidget ───────────────────────────────────────────────────

  refresh(): void {
    this._run();
  }

  // ─── Private ─────────────────────────────────────────────────────────────

  private _run(): void {
    runInInjectionContext(this._injector, () => {
      this._state.set(runWidgetDataSource(this.source()));
    });
  }
}

// ─── TableWidgetConfig ────────────────────────────────────────────────────────

interface TableWidgetConfig {
  source: WidgetDataSource<Record<string, unknown>[]>;
  columns: TableColumnDef[];
  maxRows?: number;
}

// ─── defineTableWidget ────────────────────────────────────────────────────────

/** Default span for table widgets: medium-large tile with extra row height for data. */
const TABLE_DEFAULT_SPAN: AuroraWidgetSpan = {
  minCols: 3,
  maxCols: 6,
  minRows: 3,
  maxRows: 6,
  defaultCols: 4,
  defaultRows: 4,
};

export interface DefineTableWidgetConfig extends TableWidgetConfig {
  id: string;
  translation: string;
  iconUrl: string;
  description?: string;
  permission?: string | string[];
  category?: WidgetCategory;
  span?: AuroraWidgetSpan;
  link?: AuroraWidgetLink;
}

/**
 * Factory that converts a typed `DefineTableWidgetConfig` into an
 * `AuroraWidgetDef`. The archetype config fields are placed in `inputs`
 * for forwarding via `[ngComponentOutletInputs]`.
 */
export function defineTableWidget(config: DefineTableWidgetConfig): AuroraWidgetDef {
  const { id, translation, iconUrl, description, permission, category, span, link } = config;
  const { source, columns, maxRows } = config;

  return {
    id,
    translation,
    iconUrl,
    description,
    permission,
    category,
    link,
    span: span ?? TABLE_DEFAULT_SPAN,
    inputs: {
      source,
      columns,
      ...(maxRows !== undefined && { maxRows }),
    },
    component: (): Promise<Type<unknown>> => Promise.resolve(TableWidgetComponent as Type<unknown>),
  };
}
