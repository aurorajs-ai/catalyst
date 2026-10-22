import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { AsyncSearchSelect, StringListImports, type Option } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  type AutomationGetOptionsRulesEngineEntityInput,
  type AutomationRulesEngineOption,
} from '@src/src/app/aurora.types';
import { finalize, type Observable, type Subscription } from 'rxjs';
import {
  actionParameters,
  CELL_CONTROL,
  conditionControlKind,
  conditionValueIssue,
  isValidEmail,
  parameterControlKind,
  type CellControl,
  type DraftCell,
  type DraftColumn,
  type DraftIssue,
  type RulesEngineCatalog,
} from '../data-access';

/** The options query, wired by the container: this component never talks to the server itself. */
export type RulesEngineOptionsLoader = (
  payload: AutomationGetOptionsRulesEngineEntityInput,
) => Observable<AutomationRulesEngineOption[]>;

/** One editable control: a condition cell has one, an action cell one per declared parameter. */
interface ControlSpec {
  /** Unique inside the cell: the parameter code, or `value` for a condition. */
  key: string;
  /** `null` for a condition value. */
  parameterCode: string | null;
  kind: CellControl;
  /** Visible label of a parameter that shares the cell with others; `null` falls back to the cell's. */
  label: string | null;
  target: { fieldCode: string } | { actionTypeCode: string; parameterCode: string } | null;
}

const CONDITION_KEY = 'value';
const TOGGLE_KEY = 'present';

type Translate = (key: string, params?: Record<string, unknown>) => string;

let nextId = 0;

function toOption(option: AutomationRulesEngineOption): Option {
  return { value: option.code, label: option.label };
}

function isEmpty(value: unknown): boolean {
  return (
    value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)
  );
}

/**
 * Edits one cell of one row with the control its column calls for. An absent cell is the empty
 * control; the first edit creates the cell and `cellChange` emits `undefined` when it must go
 * back to absent ("any value" for a condition, "no action" for an action).
 */
@Component({
  selector: 'automation-rules-engine-definition-cell',
  providers: [provideTranslocoScope('automation'), provideIcons({ lucideX })],
  imports: [
    NgTemplateOutlet,
    TranslocoDirective,
    NgIcon,
    AsyncSearchSelect,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmNativeSelectImports,
    HlmSwitchImports,
    HlmTextareaImports,
    StringListImports,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      class="flex items-start gap-1.5"
    >
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        @for (spec of controls(); track spec.key) {
          <div class="flex flex-col gap-1">
            <label
              [class.sr-only]="spec.label === null"
              [for]="idOf(spec)"
              hlmFieldLabel
            >
              {{ labelOf(spec) }}
            </label>
            @switch (spec.kind) {
              @case ('TOGGLE') {
                <hlm-switch
                  [aria-label]="labelOf(spec)"
                  [checked]="!!cell()"
                  [disabled]="disabled()"
                  [inputId]="idOf(spec)"
                  (checkedChange)="onToggle($event)"
                />
              }
              @case ('TEXT') {
                <input
                  [attr.aria-invalid]="isInvalid(spec) ? 'true' : null"
                  [disabled]="disabled()"
                  [forceInvalid]="isInvalid(spec)"
                  [id]="idOf(spec)"
                  [placeholder]="anyLabel(t)"
                  [value]="textOf(spec)"
                  hlmInput
                  (input)="onText(spec, $event)"
                />
              }
              @case ('MULTILINE_TEXT') {
                <textarea
                  [attr.aria-invalid]="isInvalid(spec) ? 'true' : null"
                  [disabled]="disabled()"
                  [forceInvalid]="isInvalid(spec)"
                  [id]="idOf(spec)"
                  [placeholder]="anyLabel(t)"
                  [value]="textOf(spec)"
                  hlmTextarea
                  (input)="onText(spec, $event)"
                ></textarea>
              }
              @case ('NUMBER') {
                <input
                  type="number"
                  [attr.aria-invalid]="isInvalid(spec) ? 'true' : null"
                  [disabled]="disabled()"
                  [forceInvalid]="isInvalid(spec)"
                  [id]="idOf(spec)"
                  [placeholder]="anyLabel(t)"
                  [value]="textOf(spec)"
                  hlmInput
                  (input)="onNumber(spec, $event)"
                />
              }
              @case ('ALLOWED_VALUES') {
                <ng-container *ngTemplateOutlet="select; context: { $implicit: spec }" />
              }
              @case ('OPTIONS') {
                <ng-container *ngTemplateOutlet="select; context: { $implicit: spec }" />
              }
              @case ('BOOLEAN') {
                <hlm-native-select
                  [aria-invalid]="isInvalid(spec)"
                  [disabled]="disabled()"
                  [selectId]="idOf(spec)"
                  [value]="textOf(spec)"
                  (valueChange)="onSelect(spec, $event)"
                >
                  <option
                    [selected]="textOf(spec) === ''"
                    value=""
                    hlmNativeSelectOption
                  >
                    {{ anyLabel(t) }}
                  </option>
                  <option
                    [selected]="textOf(spec) === 'true'"
                    value="true"
                    hlmNativeSelectOption
                  >
                    {{ t('automation.rules-engine-definition.CellYes') }}
                  </option>
                  <option
                    [selected]="textOf(spec) === 'false'"
                    value="false"
                    hlmNativeSelectOption
                  >
                    {{ t('automation.rules-engine-definition.CellNo') }}
                  </option>
                </hlm-native-select>
              }
              @case ('REFERENCE') {
                <au-async-search-select
                  [disabled]="disabled()"
                  [emptyMessage]="t('automation.rules-engine-definition.CellNoResults')"
                  [inputId]="idOf(spec)"
                  [loading]="loading()[spec.key] ?? false"
                  [options]="optionLists()[spec.key] ?? []"
                  [placeholder]="t('automation.rules-engine-definition.CellSearchPlaceholder')"
                  [value]="textOf(spec) || null"
                  (searchChange)="onSearch(spec, $event)"
                  (valueChange)="onReference(spec, $event)"
                />
              }
              @case ('EMAIL_LIST') {
                <ng-container *ngTemplateOutlet="stringList; context: { $implicit: spec }" />
              }
              @case ('LIST') {
                <ng-container *ngTemplateOutlet="stringList; context: { $implicit: spec }" />
              }
            }
          </div>
        }
      </div>
      @if (cell() && !isToggleOnly()) {
        <button
          data-testid="clear"
          class="bg-muted-foreground/30 text-foreground hover:bg-muted-foreground/50 mt-0.5 size-5 rounded-full text-xs transition-colors"
          type="button"
          [attr.aria-label]="
            t('automation.rules-engine-definition.CellClear', { label: ariaLabel() })
          "
          [disabled]="disabled()"
          variant="ghost"
          size="icon-xs"
          hlmBtn
          (click)="clear()"
        >
          <ng-icon name="lucideX" />
        </button>
      }

      <ng-template
        #stringList
        let-spec
      >
        <au-string-list
          [disabled]="disabled()"
          [inputId]="idOf(spec)"
          [label]="labelOf(spec)"
          [translations]="{
            emptyList: t('StringList.EmptyList'),
            add: t('StringList.Add'),
            view: t('StringList.View'),
            description: t('StringList.Description'),
            descriptionBulk: t('StringList.DescriptionBulk'),
            searchPlaceholder: t(
              spec.kind === 'LIST'
                ? 'automation.rules-engine-definition.StringListValuePlaceholder'
                : 'automation.rules-engine-definition.StringListEmailPlaceholder'
            ),
            clearSearch: t('StringList.ClearSearch'),
            bulkAdd: t('StringList.BulkAdd'),
            bulkPlaceholder: t('StringList.BulkPlaceholder'),
            bulkHint: t('StringList.BulkHint'),
            back: t('StringList.Back'),
            noMatches: t('StringList.NoMatches'),
            inlineHint: t('StringList.InlineHint'),
            show: t('StringList.Show'),
            newBadge: t('StringList.NewBadge'),
            remove: t('StringList.Remove'),
            undo: t('StringList.Undo'),
            restoreRemoved: t('StringList.RestoreRemoved'),
            allDuplicates: t('StringList.AllDuplicates'),
            noChanges: t('StringList.NoChanges'),
            reordered: t('StringList.Reordered'),
            cancel: t('StringList.Cancel'),
            apply: t('StringList.Apply'),
            previewMore: (n) => t('StringList.PreviewMore', { n: n }),
            bulkExisting: (n) => t('StringList.BulkExisting', { n: n }),
            addCount: (n) => t('StringList.AddCount', { n: n }),
            addMany: (n) => t('StringList.AddMany', { n: n }),
            itemsInList: (n) =>
              n === 1
                ? t('StringList.ItemsInListOne', { n: n })
                : t('StringList.ItemsInListOther', { n: n }),
            bulkDetected: (n) =>
              n === 1
                ? t('StringList.BulkDetectedOne', { n: n })
                : t('StringList.BulkDetectedOther', { n: n }),
            itemCount: (n) =>
              n === 1
                ? t('StringList.ItemCountOne', { n: n })
                : t('StringList.ItemCountOther', { n: n }),
            added: (n) =>
              n === 1 ? t('StringList.AddedOne', { n: n }) : t('StringList.AddedOther', { n: n }),
            duplicatesIgnored: (n) =>
              n === 1
                ? t('StringList.DuplicatesIgnoredOne', { n: n })
                : t('StringList.DuplicatesIgnoredOther', { n: n }),
            invalidIgnored: (n) =>
              n === 1
                ? t('StringList.InvalidIgnoredOne', { n: n })
                : t('StringList.InvalidIgnoredOther', { n: n }),
            addedCount: (n) =>
              n === 1
                ? t('StringList.AddedCountOne', { n: n })
                : t('StringList.AddedCountOther', { n: n }),
            removedCount: (n) =>
              n === 1
                ? t('StringList.RemovedCountOne', { n: n })
                : t('StringList.RemovedCountOther', { n: n }),
            addValue: (value) => t('StringList.AddValue', { value: value }),
            removedValue: (value) => t('StringList.RemovedValue', { value: value }),
            duplicate: (value) => t('StringList.Duplicate', { value: value }),
            reorder: (value) => t('StringList.Reorder', { value: value }),
            matchCount: (matches, total) =>
              matches === 1
                ? t('StringList.MatchCountOne', { matches: matches, total: total })
                : t('StringList.MatchCountOther', { matches: matches, total: total }),
            moved: (position, total) => t('StringList.Moved', { position: position, total: total }),
          }"
          [validator]="
            (value) => (spec.kind === 'LIST' ? valueMessage(value, t) : emailMessage(value, t))
          "
          [value]="listOf(spec)"
          mode="dialog"
          (valueChange)="onList(spec, $event)"
        />
      </ng-template>

      <ng-template
        #select
        let-spec
      >
        <hlm-native-select
          [aria-invalid]="isInvalid(spec)"
          [disabled]="disabled()"
          [selectId]="idOf(spec)"
          [value]="textOf(spec)"
          (valueChange)="onSelect(spec, $event)"
        >
          <option
            [selected]="textOf(spec) === ''"
            value=""
            hlmNativeSelectOption
          >
            {{ anyLabel(t) }}
          </option>
          @for (option of selectOptions(spec); track option.value) {
            <option
              [selected]="option.value === textOf(spec)"
              [value]="option.value"
              hlmNativeSelectOption
            >
              {{ option.label }}
            </option>
          }
        </hlm-native-select>
      </ng-template>
    </div>
  `,
})
export class RulesEngineDefinitionCell {
  readonly column = input.required<DraftColumn>();
  readonly catalog = input.required<RulesEngineCatalog>();
  /** `undefined` is an absent cell. */
  readonly cell = input.required<DraftCell | undefined>();
  readonly entityId = input.required<string>();
  /** What the control is for, spoken by assistive technology: the column and the row. */
  readonly ariaLabel = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The draft issues of THIS cell, to mark the controls that cause them. */
  readonly issues = input<readonly DraftIssue[]>([]);
  readonly loadOptions = input.required<RulesEngineOptionsLoader>();

  readonly cellChange = output<DraftCell | undefined>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly idPrefix = `rules-engine-cell-${nextId++}`;
  private readonly pending = new Map<string, Subscription>();

  private readonly loaded = signal<Record<string, Option[]>>({});
  /** The option of the code the cell holds, so its label shows whatever list is on screen. */
  private readonly known = signal<Record<string, Option>>({});
  protected readonly loading = signal<Record<string, boolean>>({});

  protected readonly controls = computed<ControlSpec[]>(() => {
    const column = this.column();
    const catalog = this.catalog();

    if (column.kind === AutomationRulesEngineDefinitionColumnKindEnum.ACTION) {
      const actionType = catalog.actionTypes.find(
        (candidate) => candidate.id === column.actionTypeId,
      );

      if (!actionType) {
        return [];
      }

      const parameters = actionParameters(actionType);

      if (parameters.length === 0) {
        return [
          {
            key: TOGGLE_KEY,
            parameterCode: null,
            kind: CELL_CONTROL.TOGGLE,
            label: null,
            target: null,
          },
        ];
      }

      return parameters.map((parameter) => ({
        key: parameter.code,
        parameterCode: parameter.code,
        kind: parameterControlKind(parameter.type),
        label: parameters.length > 1 ? parameter.label : null,
        target: { actionTypeCode: actionType.code, parameterCode: parameter.code },
      }));
    }

    const field = catalog.fields.find((candidate) => candidate.id === column.fieldId);
    const operator = catalog.operators.find((candidate) => candidate.id === column.operatorId);

    if (!field || !operator) {
      return [];
    }

    return [
      {
        key: CONDITION_KEY,
        parameterCode: null,
        kind: conditionControlKind({
          valueType: field.valueType,
          valueKind: operator.valueKind,
          allowedValues: column.allowedValues,
        }),
        label: null,
        target: { fieldCode: field.code },
      },
    ];
  });

  protected readonly isToggleOnly = computed(
    () => this.controls().length === 1 && this.controls()[0].kind === CELL_CONTROL.TOGGLE,
  );

  /** The options each OPTIONS or REFERENCE control shows, with its stored code always resolvable. */
  protected readonly optionLists = computed(() => {
    const lists: Record<string, Option[]> = {};

    for (const spec of this.controls()) {
      if (spec.kind !== CELL_CONTROL.OPTIONS && spec.kind !== CELL_CONTROL.REFERENCE) {
        continue;
      }

      const list = this.loaded()[spec.key] ?? [];
      const known = this.known()[spec.key];

      lists[spec.key] =
        known && known.value === this.textOf(spec) && !list.some((o) => o.value === known.value)
          ? [known, ...list]
          : list;
    }

    return lists;
  });

  constructor() {
    this.destroyRef.onDestroy(() =>
      this.pending.forEach((subscription) => subscription.unsubscribe()),
    );

    // An OPTIONS list is small and fixed: it loads once, as soon as the control exists.
    effect(() => {
      this.entityId();

      for (const spec of this.controls()) {
        if (spec.kind === CELL_CONTROL.OPTIONS) {
          untracked(() => this.loadList(spec));
        }
      }
    });

    // A stored code shows its label, so the options query is asked for it by code when no list
    // on screen already holds it. A stored code is never shown raw.
    effect(() => {
      for (const spec of this.controls()) {
        if (spec.kind !== CELL_CONTROL.OPTIONS && spec.kind !== CELL_CONTROL.REFERENCE) {
          continue;
        }

        const code = this.textOf(spec);
        const list = this.loaded()[spec.key];

        if (
          code === '' ||
          (spec.kind === CELL_CONTROL.OPTIONS && list === undefined) ||
          list?.some((option) => option.value === code) ||
          this.known()[spec.key]?.value === code
        ) {
          continue;
        }

        untracked(() =>
          this.request(`${spec.key}:codes`, { ...this.payloadOf(spec), codes: [code] }, (options) =>
            this.known.update((known) =>
              options.length > 0 ? { ...known, [spec.key]: toOption(options[0]) } : known,
            ),
          ),
        );
      }
    });
  }

  // ─── template helpers ──────────────────────────────────────────────────

  protected idOf(spec: ControlSpec): string {
    return `${this.idPrefix}-${spec.key}`;
  }

  protected labelOf(spec: ControlSpec): string {
    return spec.label ?? this.ariaLabel();
  }

  protected anyLabel(t: (key: string) => string): string {
    return t(
      this.column().kind === AutomationRulesEngineDefinitionColumnKindEnum.ACTION
        ? 'automation.rules-engine-definition.CellNoAction'
        : 'automation.rules-engine-definition.CellAnyValue',
    );
  }

  /**
   * `aria-invalid` is bound next to `forceInvalid` on purpose: the input's own host binding only
   * knows form controls, so `forceInvalid` alone would paint the error without announcing it.
   */
  protected isInvalid(spec: ControlSpec): boolean {
    return this.issues().some(
      (issue) => issue.parameterCode === undefined || issue.parameterCode === spec.parameterCode,
    );
  }

  /** The stored value as the text of a control; a missing one is the empty string. */
  protected textOf(spec: ControlSpec): string {
    const value = this.valueOf(spec);

    return isEmpty(value) ? '' : String(value);
  }

  /** The `au-string-list` validators: each returns the message to show, or `null` to accept. */
  protected emailMessage(value: string, t: Translate): string | null {
    return isValidEmail(value)
      ? null
      : t('automation.rules-engine-definition.StringListInvalidEmail', { value });
  }

  /** An element of a `LIST` condition passes the checks a single value passes. */
  protected valueMessage(value: string, t: Translate): string | null {
    const field = this.catalog().fields.find((candidate) => candidate.id === this.column().fieldId);
    const code = field && conditionValueIssue(value, field.valueType, this.column().allowedValues);

    return code ? t(`automation.rules-engine-definition.Issues.${code}`) : null;
  }

  protected listOf(spec: ControlSpec): string[] {
    const value = this.valueOf(spec);

    return Array.isArray(value) ? (value as string[]) : [];
  }

  protected selectOptions(spec: ControlSpec): Option[] {
    return spec.kind === CELL_CONTROL.ALLOWED_VALUES
      ? (this.column().allowedValues ?? []).map((value) => ({ value, label: value }))
      : (this.optionLists()[spec.key] ?? []);
  }

  // ─── edits ─────────────────────────────────────────────────────────────

  protected onToggle(checked: boolean): void {
    this.cellChange.emit(checked ? { value: null, values: null, parameters: null } : undefined);
  }

  protected onText(spec: ControlSpec, event: Event): void {
    this.write(spec, (event.target as HTMLInputElement | HTMLTextAreaElement).value);
  }

  protected onNumber(spec: ControlSpec, event: Event): void {
    const text = (event.target as HTMLInputElement).value;

    // A condition keeps the text the draft stores; a parameter is a real number.
    this.write(spec, spec.parameterCode === null || text === '' ? text : Number(text));
  }

  protected onSelect(spec: ControlSpec, value: string | null | undefined): void {
    if (isEmpty(value)) {
      this.clearControl(spec);

      return;
    }

    this.write(spec, value);
  }

  protected onReference(spec: ControlSpec, code: string | null): void {
    if (code === null) {
      this.clearControl(spec);

      return;
    }

    const picked = this.loaded()[spec.key]?.find((option) => option.value === code);

    if (picked) {
      this.known.update((known) => ({ ...known, [spec.key]: picked }));
    }

    this.write(spec, code);
  }

  protected onList(spec: ControlSpec, values: string[]): void {
    this.write(spec, values);
  }

  protected onSearch(spec: ControlSpec, search: string): void {
    this.loadList(spec, search);
  }

  protected clear(): void {
    this.cellChange.emit(undefined);
  }

  // ─── internals ─────────────────────────────────────────────────────────

  private valueOf(spec: ControlSpec): unknown {
    const cell = this.cell();

    if (spec.parameterCode !== null) {
      return cell?.parameters?.[spec.parameterCode];
    }

    return spec.kind === CELL_CONTROL.LIST ? cell?.values : cell?.value;
  }

  /** A condition emptied by the user is a blank value or list (an error to fix), never an absent cell. */
  private write(spec: ControlSpec, value: unknown): void {
    if (spec.parameterCode === null) {
      this.cellChange.emit(
        spec.kind === CELL_CONTROL.LIST
          ? { value: null, values: value as string[], parameters: null }
          : { value: value as string, values: null, parameters: null },
      );

      return;
    }

    const parameters = { ...this.cell()?.parameters };

    if (isEmpty(value)) {
      delete parameters[spec.parameterCode];
    } else {
      parameters[spec.parameterCode] = value;
    }

    this.cellChange.emit({ value: null, values: null, parameters });
  }

  /** Choosing "no value" in a list: a condition goes back to absent, a parameter is dropped. */
  private clearControl(spec: ControlSpec): void {
    if (spec.parameterCode === null) {
      this.cellChange.emit(undefined);

      return;
    }

    this.write(spec, undefined);
  }

  private payloadOf(spec: ControlSpec): AutomationGetOptionsRulesEngineEntityInput {
    return { entityId: this.entityId(), ...spec.target };
  }

  private loadList(spec: ControlSpec, search = ''): void {
    this.request(spec.key, { ...this.payloadOf(spec), ...(search ? { search } : {}) }, (options) =>
      this.loaded.update((loaded) => ({ ...loaded, [spec.key]: options.map(toOption) })),
    );
  }

  /** A newer request in the same slot replaces the older one, so a slow answer never overwrites. */
  private request(
    slot: string,
    payload: AutomationGetOptionsRulesEngineEntityInput,
    onResult: (options: AutomationRulesEngineOption[]) => void,
  ): void {
    // Unsubscribing finalizes the old request before the new one marks the slot as loading.
    this.pending.get(slot)?.unsubscribe();
    this.setLoading(slot, true);
    this.pending.set(
      slot,
      this.loadOptions()(payload)
        .pipe(finalize(() => this.setLoading(slot, false)))
        .subscribe(onResult),
    );
  }

  private setLoading(slot: string, value: boolean): void {
    this.loading.update((loading) => ({ ...loading, [slot]: value }));
  }
}
