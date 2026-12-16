import { Component, computed, effect, inject, input, output, untracked } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { deriveLanguageLoadedSignal, resolveEnumLabel } from '../../../lib/resolve-enum-label';
import { AsyncMultipleSearchSelect } from '../../async-multiple-search-select/async-multiple-search-select.component';
import { DatePicker } from '../../date-picker/date-picker.component';
import { DateTimePicker } from '../../datetime-picker/datetime-picker.component';
import { MultipleSearchSelect } from '../../multiple-search-select/multiple-search-select.component';
import type { Option } from '../../types';
import { FILTER_OPERATOR_TRANSLATION_KEYS } from '../lib/describe-filter-node';
import { emptyFilterLeaf, emptyFilterValue, filterValueKind } from '../lib/filter-draft';
import type { FilterableColumn, FilterLeaf, FilterOperator, RelationFilterSource } from '../types';

type ValueControl =
  | 'text'
  | 'number'
  | 'numberRange'
  | 'dateRange'
  | 'dateTimeRange'
  | 'boolean'
  | 'options'
  | 'relation';

/**
 * One row of the filter builder: column, operator and the value control its filter type needs.
 * Presentational: it never mutates `leaf`, every edit emits a new leaf through `change`.
 */
@Component({
  selector: 'au-filter-condition',
  imports: [
    NgIcon,
    TranslocoDirective,
    HlmButtonImports,
    HlmInputImports,
    HlmNativeSelectImports,
    AsyncMultipleSearchSelect,
    DatePicker,
    DateTimePicker,
    MultipleSearchSelect,
  ],
  providers: [provideIcons({ lucideX })],
  host: { class: 'block' },
  template: `
    <!--
      A native 'change' of an inner input would bubble to the host and reach a parent's
      (change) binding, which is also this component's output name.
    -->
    <div
      *transloco="let t"
      class="flex flex-col gap-2 rounded-md border p-2"
      (change)="$event.stopPropagation()"
    >
      <div class="flex items-center gap-2">
        <hlm-native-select
          class="min-w-0 flex-1"
          [attr.aria-label]="t('SelectColumn')"
          [value]="leaf().c"
          size="sm"
          (valueChange)="onColumnChange($event)"
        >
          @for (col of columns(); track col.key) {
            <option
              [value]="col.key"
              hlmNativeSelectOption
            >
              {{ col.label }}
            </option>
          }
        </hlm-native-select>
        <hlm-native-select
          class="min-w-0 flex-1"
          [attr.aria-label]="column().label"
          [value]="leaf().o"
          size="sm"
          (valueChange)="onOperatorChange($event)"
        >
          @for (operator of column().operators; track operator) {
            <option
              [value]="operator"
              hlmNativeSelectOption
            >
              {{ t(operatorKey(operator)) }}
            </option>
          }
        </hlm-native-select>
        <button
          type="button"
          [attr.aria-label]="t('Delete')"
          hlmBtn
          variant="ghost"
          size="icon-sm"
          (click)="remove.emit()"
        >
          <ng-icon name="lucideX" />
        </button>
      </div>

      @switch (control()) {
        @case ('text') {
          <input
            class="h-8 w-full"
            [value]="single()"
            [placeholder]="t('Value')"
            hlmInput
            (input)="onSingleInput($event)"
          />
        }
        @case ('number') {
          <input
            type="number"
            class="h-8 w-full"
            [value]="single()"
            [placeholder]="t('Value')"
            hlmInput
            step="any"
            (input)="onSingleInput($event)"
          />
        }
        @case ('numberRange') {
          <div class="grid grid-cols-2 gap-2">
            <input
              type="number"
              class="h-8 w-full"
              [attr.aria-label]="t('From')"
              [value]="range()[0]"
              [placeholder]="t('From')"
              hlmInput
              step="any"
              (input)="onBoundInput(0, $event)"
            />
            <input
              type="number"
              class="h-8 w-full"
              [attr.aria-label]="t('To')"
              [value]="range()[1]"
              [placeholder]="t('To')"
              hlmInput
              step="any"
              (input)="onBoundInput(1, $event)"
            />
          </div>
        }
        @case ('dateRange') {
          <div class="grid grid-cols-2 gap-2">
            <div class="flex flex-col gap-1">
              <span class="text-muted-foreground text-xs">{{ t('From') }}</span>
              <au-date-picker
                [value]="range()[0] || null"
                (valueChange)="onBound(0, $event)"
              />
            </div>
            <div class="flex flex-col gap-1">
              <span class="text-muted-foreground text-xs">{{ t('To') }}</span>
              <au-date-picker
                [value]="range()[1] || null"
                (valueChange)="onBound(1, $event)"
              />
            </div>
          </div>
        }
        @case ('dateTimeRange') {
          <div class="grid grid-cols-2 gap-2">
            <div class="flex flex-col gap-1">
              <span class="text-muted-foreground text-xs">{{ t('From') }}</span>
              <au-datetime-picker
                [value]="range()[0] || null"
                (valueChange)="onBound(0, $event)"
              />
            </div>
            <div class="flex flex-col gap-1">
              <span class="text-muted-foreground text-xs">{{ t('To') }}</span>
              <au-datetime-picker
                [value]="range()[1] || null"
                (valueChange)="onBound(1, $event)"
              />
            </div>
          </div>
        }
        @case ('boolean') {
          <hlm-native-select
            class="w-full"
            [attr.aria-label]="column().label"
            [value]="single()"
            size="sm"
            (valueChange)="onSingle($event ?? '')"
          >
            <option
              value=""
              hlmNativeSelectOption
            ></option>
            <option
              value="true"
              hlmNativeSelectOption
            >
              {{ t('Yes') }}
            </option>
            <option
              value="false"
              hlmNativeSelectOption
            >
              {{ t('No') }}
            </option>
          </hlm-native-select>
        }
        @case ('options') {
          <au-multiple-search-select
            [value]="list()"
            [options]="enumOptions()"
            [placeholder]="t('SearchPlaceholder')"
            [emptyMessage]="t('NoResults')"
            (valueChange)="onList($event)"
          />
        }
        @case ('relation') {
          @let source = relationSource();
          <au-async-multiple-search-select
            [value]="list()"
            [options]="source.options()"
            [selected]="relationSelected()"
            [loading]="source.loading()"
            [placeholder]="t('SearchPlaceholder')"
            [emptyMessage]="t('NoResults')"
            (valueChange)="onList($event)"
            (searchChange)="source.onSearch($event)"
            (loadMore)="source.onLoadMore()"
          />
        }
      }
    </div>
  `,
})
export class FilterCondition {
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly columns = input.required<FilterableColumn[]>();
  readonly leaf = input.required<FilterLeaf>();
  /** Data sources of the relation columns, keyed by column id. */
  readonly relationSources = input<Readonly<Record<string, RelationFilterSource>>>({});

  // outputs
  readonly change = output<FilterLeaf>();
  readonly remove = output<void>();

  protected readonly column = computed<FilterableColumn>(() => {
    const key = this.leaf().c;
    const column = this.columns().find((candidate) => candidate.key === key);
    if (column === undefined)
      throw new Error(`au-filter-condition: unknown filter column "${key}"`);
    return column;
  });

  protected readonly control = computed<ValueControl>(() => {
    switch (this.column().filter.type) {
      case 'number':
        return filterValueKind(this.leaf().o) === 'range' ? 'numberRange' : 'number';
      case 'date':
        return 'dateRange';
      case 'dateTime':
        return 'dateTimeRange';
      case 'boolean':
        return 'boolean';
      case 'enum':
      case 'enumArray':
        return 'options';
      case 'relation':
        return 'relation';
      case 'text':
      case 'id':
      case 'textArray':
        return 'text';
    }
  });

  protected readonly single = computed(() => {
    const value = this.leaf().v;
    return typeof value === 'string' ? value : '';
  });

  protected readonly range = computed<readonly [string, string]>(() => {
    const value = this.leaf().v;
    return typeof value === 'string' ? ['', ''] : [value[0] ?? '', value[1] ?? ''];
  });

  protected readonly list = computed<string[]>(() => {
    const value = this.leaf().v;
    return typeof value === 'string' ? [] : [...value];
  });

  private readonly enumPrefix = computed(() => {
    const filter = this.column().filter;
    return filter.type === 'enum' || filter.type === 'enumArray' ? filter.i18nPrefix : '';
  });

  // Re-emits once the enum scope of the active language has loaded, so the labels do not go stale.
  private readonly languageLoaded = deriveLanguageLoadedSignal(this.transloco, this.enumPrefix);

  protected readonly enumOptions = computed<Option[]>(() => {
    this.languageLoaded();
    const filter = this.column().filter;
    if (filter.type !== 'enum' && filter.type !== 'enumArray') return [];
    return filter.options.map((value) => ({
      value,
      label: resolveEnumLabel(this.transloco, filter.i18nPrefix, value),
    }));
  });

  // The picker opens with an empty list otherwise: the select never asks for the first page itself.
  private readonly loadRelationFirstPage = effect(() => {
    if (this.control() !== 'relation') return;
    const source = this.relationSource();
    untracked(() => source.loadFirstPage());
  });

  protected readonly relationSource = computed<RelationFilterSource>(() => {
    const key = this.leaf().c;
    const source = this.relationSources()[key];
    if (source === undefined)
      throw new Error(`au-filter-condition: no relation source for "${key}"`);
    return source;
  });

  /** Ids of the leaf with a known name; the control shows any other id as is. */
  protected readonly relationSelected = computed<Option[]>(() => {
    const labels = this.relationSource().labels();
    return this.list().flatMap((id) => {
      const label = labels.get(id);
      return label === undefined ? [] : [{ value: id, label }];
    });
  });

  protected operatorKey(operator: FilterOperator): string {
    return FILTER_OPERATOR_TRANSLATION_KEYS[operator];
  }

  protected onColumnChange(key: string | null | undefined): void {
    const column = this.columns().find((candidate) => candidate.key === key);
    if (column === undefined || column.key === this.leaf().c) return;
    this.change.emit(emptyFilterLeaf(column));
  }

  protected onOperatorChange(operator: string | null | undefined): void {
    const leaf = this.leaf();
    if (operator === null || operator === undefined || operator === leaf.o) return;
    const keepsValue = filterValueKind(operator) === filterValueKind(leaf.o);
    this.change.emit({
      c: leaf.c,
      o: operator,
      v: keepsValue ? leaf.v : emptyFilterValue(operator),
    });
  }

  protected onSingleInput(event: Event): void {
    this.onSingle((event.target as HTMLInputElement).value);
  }

  protected onSingle(value: string): void {
    this.change.emit({ ...this.leaf(), v: value });
  }

  protected onBoundInput(index: 0 | 1, event: Event): void {
    this.onBound(index, (event.target as HTMLInputElement).value);
  }

  protected onBound(index: 0 | 1, value: string | null): void {
    const [from, to] = this.range();
    const bound = value ?? '';
    this.change.emit({ ...this.leaf(), v: index === 0 ? [bound, to] : [from, bound] });
  }

  protected onList(ids: string[]): void {
    this.change.emit({ ...this.leaf(), v: ids });
  }
}
