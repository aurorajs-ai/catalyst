/**
 * Shared configuration editor for the three report widgets (design D4/D6/D7,
 * tasks.md 4.2/4.3). ONE component, parameterized by `kind` (`ReportWidgetKind`):
 * the widget kind decides which mapping controls show (Value = row index + N
 * columns; Series = X dimension + Y measures + chartType; Table = column subset
 * + row limit), everything else — report picker, probe execution, period
 * controls, validation gating — is shared.
 *
 * Satisfies the editor protocol `WidgetCatalogDialogComponent` mounts (design D4):
 * a `config` input (the initial value, `null` when adding) and two outputs,
 * `confirmed` (the new configuration) and `cancelled`. `kind` is this
 * component's OWN extra input — see `value/series/table-report-widget-editor
 * .component.ts` for how each widget's `editor()` factory fixes it (task 4.12,
 * out of this run's scope): a thin per-kind wrapper is the simplest mechanism
 * that fits the group-2 contract, since `AuroraWidgetConfigContract.editor()`
 * only promises a `Type<unknown>` with no room for an extra constructor arg.
 *
 * The editor is the ONLY place that reads the report catalog (D7): it never
 * lets the user type a report id or a column key by hand — every choice comes
 * from `queryReportCatalog()` (report + declared filter descriptors) or from
 * a probe execution of the chosen report (its result columns). Confirm is
 * disabled while the widget's own `validate*WidgetConfig` (group 3) rejects the
 * draft, fed with BOTH the descriptors and the probe's columns as context —
 * the user cannot confirm what the widget would reject at render time.
 */
import {
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type {
  FilterDescriptor,
  ReportColumnMeta,
  ReportDefinition,
  WidgetConfigValidation,
} from '@aurora';
import { isTooLargeResult } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { catchError, of } from 'rxjs';
import { makeExecuteReportFn, queryReportCatalog } from '../report-catalog/data-access';
import type { PeriodUnit, RelativePeriod } from './relative-period';
import type { ReportWidgetFilters, SeriesChartType } from './report-widget-config.types';
import { REPORT_WIDGET_CONFIG_VERSION } from './report-widget-config.validators';
import {
  dimensionColumns,
  emptyMappingDraft,
  mappingForKind,
  measureColumns,
  periodableFilterDescriptors,
  pruneMappingDraft,
  prunePeriodFilters,
  seedMappingDraft,
  validateDraftForKind,
  type ReportWidgetKind,
  type ReportWidgetMappingDraft,
} from './report-widget-editor.derive';

export type { ReportWidgetKind } from './report-widget-editor.derive';

const PERIOD_UNITS: PeriodUnit[] = ['day', 'week', 'month', 'quarter', 'year'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

@Component({
  selector: 'au-report-widget-config-editor',
  imports: [
    TranslocoDirective,
    HlmButtonImports,
    HlmCheckboxImports,
    HlmFieldImports,
    HlmInputImports,
    HlmNativeSelectImports,
    HlmSwitchImports,
  ],
  providers: [provideTranslocoScope('reporting')],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <div class="flex flex-col gap-5">
        <!-- Report picker (D7 phase 0): the ONLY source of a reportId is this list. -->
        <hlm-field class="gap-1.5">
          <label
            for="report-select"
            hlmFieldLabel
          >
            {{ t('reporting.widgetEditor.ReportLabel') }}
          </label>
          <hlm-native-select
            id="report-select"
            data-testid="report-select"
            [value]="selectedReportId() ?? ''"
            (valueChange)="onSelectReport($event)"
          >
            <option
              value=""
              disabled
              hlmNativeSelectOption
            >
              {{ t('reporting.widgetEditor.SelectReportPlaceholder') }}
            </option>
            @for (report of allReports(); track report.id) {
              <option
                [attr.data-report-id]="report.id"
                [value]="report.id"
                hlmNativeSelectOption
              >
                {{ report.name }}
              </option>
            }
          </hlm-native-select>
          @if (catalogError()) {
            <p class="text-destructive text-xs">
              {{ t('reporting.widgetEditor.CatalogLoadError') }}
            </p>
          }
        </hlm-field>

        @if (selectedReport(); as report) {
          @if (probeLoading()) {
            <p
              data-testid="probe-loading"
              class="text-muted-foreground text-xs"
            >
              {{ t('reporting.widgetEditor.ProbeLoading') }}
            </p>
          } @else if (probeError()) {
            <p
              data-testid="probe-error"
              class="text-destructive text-xs"
            >
              {{ t('reporting.widgetEditor.ProbeError') }}
            </p>
          } @else {
            <!-- Periods (D7): only declared dateRange/within filters, never a fixed date. -->
            @if (periodableDescriptors().length > 0) {
              <div
                data-testid="periods-section"
                class="flex flex-col gap-3"
              >
                <span class="text-sm font-medium">
                  {{ t('reporting.widgetEditor.PeriodsTitle') }}
                </span>
                @for (descriptor of periodableDescriptors(); track descriptor.id) {
                  <div
                    class="flex flex-wrap items-end gap-2"
                    [attr.data-filter-key]="descriptor.id"
                  >
                    <hlm-field class="w-auto min-w-[140px] gap-1">
                      <label hlmFieldLabel>{{ descriptor.label }}</label>
                      <hlm-native-select
                        [attr.data-testid]="'period-mode-' + descriptor.id"
                        [value]="periodMode(descriptor.id)"
                        (valueChange)="setPeriodMode(descriptor.id, $event)"
                      >
                        <option
                          value="none"
                          hlmNativeSelectOption
                        >
                          {{ t('reporting.widgetEditor.PeriodMode.None') }}
                        </option>
                        <option
                          value="rolling"
                          hlmNativeSelectOption
                        >
                          {{ t('reporting.widgetEditor.PeriodMode.Rolling') }}
                        </option>
                        <option
                          value="calendar"
                          hlmNativeSelectOption
                        >
                          {{ t('reporting.widgetEditor.PeriodMode.Calendar') }}
                        </option>
                      </hlm-native-select>
                    </hlm-field>

                    @if (periodOf(descriptor.id); as period) {
                      @if (period.mode === 'rolling') {
                        <hlm-field class="w-20 gap-1">
                          <label hlmFieldLabel>
                            {{ t('reporting.widgetEditor.PeriodAmountLabel') }}
                          </label>
                          <input
                            [attr.data-testid]="'period-amount-' + descriptor.id"
                            type="number"
                            [value]="period.amount"
                            min="1"
                            (input)="
                              setPeriodAmount(descriptor.id, $any($event.target).valueAsNumber)
                            "
                            hlmInput
                          />
                        </hlm-field>
                      }
                      <hlm-field class="w-auto min-w-[120px] gap-1">
                        <label hlmFieldLabel>
                          {{ t('reporting.widgetEditor.PeriodUnitLabel') }}
                        </label>
                        <hlm-native-select
                          [attr.data-testid]="'period-unit-' + descriptor.id"
                          [value]="period.unit"
                          (valueChange)="setPeriodUnit(descriptor.id, $any($event))"
                        >
                          @for (unit of periodUnits; track unit) {
                            <option
                              [value]="unit"
                              hlmNativeSelectOption
                            >
                              {{ t('reporting.widgetEditor.PeriodUnit.' + unit) }}
                            </option>
                          }
                        </hlm-native-select>
                      </hlm-field>
                      @if (period.mode === 'calendar') {
                        <hlm-field class="w-auto min-w-[140px] gap-1">
                          <label hlmFieldLabel>
                            {{ t('reporting.widgetEditor.PeriodOffsetLabel') }}
                          </label>
                          <hlm-native-select
                            [attr.data-testid]="'period-offset-' + descriptor.id"
                            [value]="period.offset.toString()"
                            (valueChange)="setPeriodOffset(descriptor.id, $any($event))"
                          >
                            <option
                              value="0"
                              hlmNativeSelectOption
                            >
                              {{ t('reporting.widgetEditor.PeriodOffset.Current') }}
                            </option>
                            <option
                              value="-1"
                              hlmNativeSelectOption
                            >
                              {{ t('reporting.widgetEditor.PeriodOffset.Previous') }}
                            </option>
                          </hlm-native-select>
                        </hlm-field>
                      }
                    }
                  </div>
                }
              </div>
            }

            <!-- Mapping — the only part specific to the widget kind (D7). -->
            @switch (kind()) {
              @case ('value') {
                <div
                  data-testid="mapping-value"
                  class="flex flex-col gap-3"
                >
                  <hlm-field class="gap-1.5">
                    <label hlmFieldLabel>{{ t('reporting.widgetEditor.ColumnsLabel') }}</label>
                    <div
                      data-testid="value-columns"
                      class="flex flex-col gap-1.5"
                    >
                      @for (column of anyRoleColumns(); track column.key) {
                        <label class="flex items-center gap-2 text-sm">
                          <hlm-checkbox
                            [attr.data-column-key]="column.key"
                            [checked]="mapping().columns.includes(column.key)"
                            (checkedChange)="toggleColumn(column.key, $event)"
                          />
                          {{ column.label ?? column.key }}
                        </label>
                      }
                    </div>
                  </hlm-field>
                  <hlm-field class="w-32 gap-1.5">
                    <label hlmFieldLabel>{{ t('reporting.widgetEditor.RowIndexLabel') }}</label>
                    <input
                      data-testid="row-index-input"
                      type="number"
                      [value]="mapping().rowIndex"
                      min="0"
                      (input)="setRowIndex($any($event.target).valueAsNumber)"
                      hlmInput
                    />
                  </hlm-field>
                  <label class="flex items-center gap-2 text-sm">
                    <hlm-switch
                      data-testid="compare-switch"
                      [checked]="mapping().compare && hasAnyPeriod()"
                      [disabled]="!hasAnyPeriod()"
                      (checkedChange)="setCompare($event)"
                    />
                    {{ t('reporting.widgetEditor.CompareLabel') }}
                  </label>
                </div>
              }
              @case ('series') {
                <div
                  data-testid="mapping-series"
                  class="flex flex-col gap-3"
                >
                  <hlm-field class="gap-1.5">
                    <label hlmFieldLabel>{{ t('reporting.widgetEditor.SeriesXLabel') }}</label>
                    <hlm-native-select
                      data-testid="series-x-select"
                      [value]="mapping().x"
                      (valueChange)="setSeriesX($any($event))"
                    >
                      <option
                        value=""
                        disabled
                        hlmNativeSelectOption
                      >
                        {{ t('reporting.widgetEditor.SelectColumnPlaceholder') }}
                      </option>
                      @for (column of dimensionOptions(); track column.key) {
                        <option
                          [attr.data-column-key]="column.key"
                          [value]="column.key"
                          hlmNativeSelectOption
                        >
                          {{ column.label ?? column.key }}
                        </option>
                      }
                    </hlm-native-select>
                  </hlm-field>
                  <hlm-field class="gap-1.5">
                    <label hlmFieldLabel>{{ t('reporting.widgetEditor.SeriesYLabel') }}</label>
                    <div
                      data-testid="series-y-columns"
                      class="flex flex-col gap-1.5"
                    >
                      @for (column of measureOptions(); track column.key) {
                        <label class="flex items-center gap-2 text-sm">
                          <hlm-checkbox
                            [attr.data-column-key]="column.key"
                            [checked]="mapping().y.includes(column.key)"
                            (checkedChange)="toggleSeriesY(column.key, $event)"
                          />
                          {{ column.label ?? column.key }}
                        </label>
                      }
                    </div>
                  </hlm-field>
                  <hlm-field class="w-40 gap-1.5">
                    <label hlmFieldLabel>{{ t('reporting.widgetEditor.ChartTypeLabel') }}</label>
                    <hlm-native-select
                      data-testid="chart-type-select"
                      [value]="mapping().chartType"
                      (valueChange)="setChartType($any($event))"
                    >
                      <option
                        value="line"
                        hlmNativeSelectOption
                      >
                        {{ t('reporting.widgetEditor.ChartType.Line') }}
                      </option>
                      <option
                        value="bar"
                        hlmNativeSelectOption
                      >
                        {{ t('reporting.widgetEditor.ChartType.Bar') }}
                      </option>
                    </hlm-native-select>
                  </hlm-field>
                </div>
              }
              @case ('table') {
                <div
                  data-testid="mapping-table"
                  class="flex flex-col gap-3"
                >
                  <hlm-field class="gap-1.5">
                    <label hlmFieldLabel>{{ t('reporting.widgetEditor.ColumnsLabel') }}</label>
                    <div
                      data-testid="table-columns"
                      class="flex flex-col gap-1.5"
                    >
                      @for (column of anyRoleColumns(); track column.key) {
                        <label class="flex items-center gap-2 text-sm">
                          <hlm-checkbox
                            [attr.data-column-key]="column.key"
                            [checked]="mapping().columns.includes(column.key)"
                            (checkedChange)="toggleColumn(column.key, $event)"
                          />
                          {{ column.label ?? column.key }}
                        </label>
                      }
                    </div>
                  </hlm-field>
                  <hlm-field class="w-32 gap-1.5">
                    <label hlmFieldLabel>{{ t('reporting.widgetEditor.LimitLabel') }}</label>
                    <input
                      data-testid="limit-input"
                      type="number"
                      [value]="mapping().limit"
                      min="1"
                      max="50"
                      (input)="setLimit($any($event.target).valueAsNumber)"
                      hlmInput
                    />
                  </hlm-field>
                </div>
              }
            }
          }
        }

        <div class="flex justify-end gap-2 pt-2">
          <button
            data-testid="cancel-button"
            type="button"
            hlmBtn
            variant="outline"
            (click)="cancelled.emit()"
          >
            {{ t('reporting.widgetEditor.Cancel') }}
          </button>
          <button
            data-testid="confirm-button"
            type="button"
            [disabled]="!canConfirm()"
            hlmBtn
            (click)="onConfirm()"
          >
            {{ t('reporting.widgetEditor.Confirm') }}
          </button>
        </div>
      </div>
    </ng-container>
  `,
})
export class ReportWidgetConfigEditorComponent {
  // ── Contract inputs (design D4) ──────────────────────────────────────────────

  /** Which widget is being configured — decides the mapping controls (see file header). */
  readonly kind = input.required<ReportWidgetKind>();
  /** The instance's stored configuration, or `null` when adding a new widget. */
  readonly config = input<unknown>(null);

  readonly confirmed = output<unknown>();
  readonly cancelled = output<void>();

  // ── DI ────────────────────────────────────────────────────────────────────────

  private readonly injector = inject(Injector);

  protected readonly periodUnits = PERIOD_UNITS;

  // ── Report catalog (D7 — the editor is the only reader) ─────────────────────

  protected readonly catalogError = signal(false);

  protected readonly allReports = toSignal(
    queryReportCatalog().pipe(
      catchError(() => {
        this.catalogError.set(true);
        return of([] as ReportDefinition[]);
      }),
    ),
    { initialValue: [] as ReportDefinition[] },
  );

  /** Seeded once from the initial `config.reportId` (reconfigure flow); mutable afterwards. */
  protected readonly selectedReportId = linkedSignal<string | null>(() => {
    const cfg = this.config();
    return isRecord(cfg) && typeof cfg['reportId'] === 'string' ? cfg['reportId'] : null;
  });

  protected readonly selectedReport = computed<ReportDefinition | null>(
    () => this.allReports().find((r) => r.id === this.selectedReportId()) ?? null,
  );

  protected readonly periodableDescriptors = computed<FilterDescriptor[]>(() =>
    periodableFilterDescriptors(this.selectedReport()?.filterDescriptors ?? []),
  );

  // ── Periods (D7/D8) — seeded once from the initial `config.filters` ─────────

  protected readonly filtersByKey = linkedSignal<ReportWidgetFilters>(() => {
    const cfg = this.config();
    return isRecord(cfg) && isRecord(cfg['filters']) ? (cfg['filters'] as ReportWidgetFilters) : {};
  });

  protected readonly hasAnyPeriod = computed(() => Object.keys(this.filtersByKey()).length > 0);

  protected periodMode(filterKey: string): 'none' | 'rolling' | 'calendar' {
    return this.filtersByKey()[filterKey]?.mode ?? 'none';
  }

  protected periodOf(filterKey: string): RelativePeriod | undefined {
    return this.filtersByKey()[filterKey];
  }

  protected setPeriodMode(filterKey: string, mode: string | null | undefined): void {
    if (mode !== 'rolling' && mode !== 'calendar') {
      this.filtersByKey.update(({ [filterKey]: _removed, ...rest }) => rest);
      return;
    }
    const next: RelativePeriod =
      mode === 'rolling'
        ? { mode: 'rolling', amount: 1, unit: 'day' }
        : { mode: 'calendar', unit: 'day', offset: 0 };
    this.filtersByKey.update((current) => ({ ...current, [filterKey]: next }));
  }

  protected setPeriodAmount(filterKey: string, amount: number): void {
    this.filtersByKey.update((current) => {
      const period = current[filterKey];
      if (period?.mode !== 'rolling' || !Number.isFinite(amount)) {
        return current;
      }
      return { ...current, [filterKey]: { ...period, amount: Math.max(1, Math.trunc(amount)) } };
    });
  }

  protected setPeriodUnit(filterKey: string, unit: PeriodUnit): void {
    this.filtersByKey.update((current) => {
      const period = current[filterKey];
      if (!period) {
        return current;
      }
      return { ...current, [filterKey]: { ...period, unit } };
    });
  }

  protected setPeriodOffset(filterKey: string, offsetValue: string): void {
    const offset = offsetValue === '-1' ? -1 : 0;
    this.filtersByKey.update((current) => {
      const period = current[filterKey];
      if (period?.mode !== 'calendar') {
        return current;
      }
      return { ...current, [filterKey]: { ...period, offset } };
    });
  }

  // ── Report selection ─────────────────────────────────────────────────────────

  protected onSelectReport(reportId: string | null | undefined): void {
    this.selectedReportId.set(reportId || null);
    // A new report has its own columns and filter descriptors — carrying over the
    // previous report's filters/mapping would only ever fail validation silently.
    this.filtersByKey.set({});
    this.mapping.set(emptyMappingDraft());
  }

  // ── Probe execution (D7 — ONE probe run per report selection) ───────────────

  protected readonly probeLoading = signal(false);
  protected readonly probeError = signal(false);
  protected readonly probeColumns = signal<ReportColumnMeta[]>([]);

  private probeToken = 0;

  constructor() {
    effect(() => {
      const report = this.selectedReport();
      this.runProbe(report);
    });
  }

  private runProbe(report: ReportDefinition | null): void {
    const token = ++this.probeToken;
    if (report === null) {
      this.probeLoading.set(false);
      this.probeError.set(false);
      this.probeColumns.set([]);
      return;
    }
    this.probeLoading.set(true);
    this.probeError.set(false);
    const executeFn = runInInjectionContext(this.injector, () => makeExecuteReportFn(report));
    executeFn({}).subscribe({
      next: (result) => {
        if (token !== this.probeToken) {
          return;
        }
        this.probeLoading.set(false);
        if (isTooLargeResult(result)) {
          this.probeError.set(true);
          this.probeColumns.set([]);
          return;
        }
        this.probeColumns.set(result.columns);
        // D7 phase 3 (SPEC CONFORMITY, reconfigure flow): the probe just told us which
        // columns/filter keys are ACTUALLY valid for this report. A stored column the
        // probe no longer returns, or a filter key the cube no longer declares as
        // periodable, must be dropped from the draft NOW — not left stuck forever with
        // no control to remove it (the validator would otherwise keep rejecting the
        // draft even after the user picks a fresh valid selection). Never runs before
        // the probe returns: `result.columns` is the real, current source of truth.
        this.mapping.update((m) => pruneMappingDraft(this.kind(), m, result.columns));
        this.filtersByKey.update((f) => prunePeriodFilters(f, report.filterDescriptors ?? []));
      },
      error: () => {
        if (token !== this.probeToken) {
          return;
        }
        this.probeLoading.set(false);
        this.probeError.set(true);
        this.probeColumns.set([]);
      },
    });
  }

  protected readonly dimensionOptions = computed(() => dimensionColumns(this.probeColumns()));
  protected readonly measureOptions = computed(() => measureColumns(this.probeColumns()));
  /** Value/Table accept a column of either role. */
  protected readonly anyRoleColumns = computed(() => this.probeColumns());

  // ── Mapping (the widget-kind-specific part, D7) ──────────────────────────────

  protected readonly mapping = linkedSignal<ReportWidgetMappingDraft>(() => {
    const cfg = this.config();
    return seedMappingDraft(this.kind(), isRecord(cfg) ? cfg['mapping'] : undefined);
  });

  protected toggleColumn(key: string, checked: boolean): void {
    this.mapping.update((m) => ({
      ...m,
      columns: checked ? [...m.columns, key] : m.columns.filter((c) => c !== key),
    }));
  }

  protected setRowIndex(value: number): void {
    if (!Number.isFinite(value)) {
      return;
    }
    this.mapping.update((m) => ({ ...m, rowIndex: Math.max(0, Math.trunc(value)) }));
  }

  protected setCompare(value: boolean): void {
    this.mapping.update((m) => ({ ...m, compare: value }));
  }

  protected setSeriesX(value: string): void {
    this.mapping.update((m) => ({ ...m, x: value }));
  }

  protected toggleSeriesY(key: string, checked: boolean): void {
    this.mapping.update((m) => ({
      ...m,
      y: checked ? [...m.y, key] : m.y.filter((c) => c !== key),
    }));
  }

  protected setChartType(value: SeriesChartType): void {
    this.mapping.update((m) => ({ ...m, chartType: value }));
  }

  protected setLimit(value: number): void {
    if (!Number.isFinite(value)) {
      return;
    }
    this.mapping.update((m) => ({ ...m, limit: Math.trunc(value) }));
  }

  // ── Draft + validation (D7 — same validator the widget uses at render time) ─

  private readonly effectiveMapping = computed(() => {
    const m = this.mapping();
    // The comparison toggle is unavailable with no period (spec): force it off in
    // the draft even if the switch was checked before the last period was cleared.
    const draft = this.kind() === 'value' ? { ...m, compare: m.compare && this.hasAnyPeriod() } : m;
    return mappingForKind(this.kind(), draft);
  });

  protected readonly draft = computed<Record<string, unknown>>(() => ({
    version: REPORT_WIDGET_CONFIG_VERSION,
    reportId: this.selectedReportId() ?? '',
    filters: this.filtersByKey(),
    mapping: this.effectiveMapping(),
  }));

  protected readonly validation = computed<WidgetConfigValidation>(() =>
    validateDraftForKind(this.kind(), this.draft(), {
      filterDescriptors: this.selectedReport()?.filterDescriptors ?? [],
      resultColumns: this.probeColumns(),
    }),
  );

  protected readonly canConfirm = computed(() => this.validation().valid);

  protected onConfirm(): void {
    if (!this.canConfirm()) {
      return;
    }
    this.confirmed.emit(this.draft());
  }
}
