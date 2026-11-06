import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { StringListImports } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideChevronUp, lucidePlus, lucideTrash2 } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  AutomationRulesEngineDefinitionColumnKindEnum as ColumnKind,
  AutomationRulesEngineOperatorValueKindEnum as ValueKind,
} from '@src/src/app/aurora.types';
import {
  canRestrictValues,
  columnLabel,
  groupColumns,
  moveItem,
  operatorsForField,
  validateDraft,
  type DefinitionDraft,
  type DraftCell,
  type DraftColumn,
  type DraftRow,
  type RulesEngineCatalog,
} from '../data-access';
import {
  RulesEngineDefinitionCell,
  type RulesEngineOptionsLoader,
} from './rules-engine-definition-cell.component';

let nextId = 0;

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([candidate]) => candidate !== key));
}

/**
 * Edits one definition: its name, its columns and its rows. The edits live in a working copy of
 * the `draft` input; `draftChange` reports every edit and `save` emits the copy once it passes the
 * client-side checks. Which controls are enabled follows the two permissions the container passes.
 */
@Component({
  selector: 'automation-rules-engine-definition-editor',
  providers: [
    provideTranslocoScope('automation'),
    provideIcons({ lucideChevronDown, lucideChevronUp, lucidePlus, lucideTrash2 }),
  ],
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmAlertImports,
    NgTemplateOutlet,
    HlmButtonImports,
    HlmCardImports,
    HlmFieldImports,
    HlmInputImports,
    HlmNativeSelectImports,
    HlmSpinnerImports,
    HlmSwitchImports,
    HlmTableImports,
    HlmTextareaImports,
    RulesEngineDefinitionCell,
    StringListImports,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      class="flex flex-col gap-6"
    >
      <section
        [attr.aria-labelledby]="idOf('structure-title')"
        data-block="structure"
        hlmCard
      >
        <div
          class="flex flex-col gap-4"
          hlmCardContent
        >
          <h2
            class="text-base font-semibold"
            [id]="idOf('structure-title')"
          >
            {{ t('automation.rules-engine-definition.EditorStructure') }}
          </h2>
          <div hlmField>
            <label
              [for]="idOf('name')"
              hlmFieldLabel
            >
              {{ t('automation.rules-engine-definition.EditorName') }}
            </label>
            <input
              [disabled]="!canEditStructure()"
              [forceInvalid]="hasIssue('NAME_INVALID')"
              [id]="idOf('name')"
              [value]="working().name"
              hlmInput
              (input)="setName($event)"
            />
          </div>
          <!-- #region AI customizations -->
          <div hlmField>
            <label
              [for]="idOf('description')"
              hlmFieldLabel
            >
              {{ t('automation.rules-engine-definition.EditorDescription') }}
            </label>
            <textarea
              [disabled]="!canEditStructure()"
              [id]="idOf('description')"
              [placeholder]="t('automation.rules-engine-definition.EditorDescriptionPlaceholder')"
              [value]="working().description"
              hlmTextarea
              (input)="setDescription($event)"
            ></textarea>
          </div>
          <!-- #endregion AI customizations -->

          <section
            class="flex flex-col gap-3"
            data-section="conditions"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-sm font-semibold">
                {{ t('automation.rules-engine-definition.EditorConditions') }}
              </h3>
              <button
                data-testid="add-condition"
                type="button"
                [disabled]="!canEditStructure()"
                variant="outline"
                size="sm"
                hlmBtn
                (click)="addColumn(columnKind.CONDITION)"
              >
                <ng-icon name="lucidePlus" />
                {{ t('automation.rules-engine-definition.EditorAddCondition') }}
              </button>
            </div>

            @for (
              column of conditionViews();
              track column.id;
              let first = $first;
              let last = $last
            ) {
              <ng-container
                *ngTemplateOutlet="
                  columnCard;
                  context: { $implicit: column, first: first, last: last }
                "
              />
            }
          </section>

          <section
            class="flex flex-col gap-3"
            data-section="actions"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-sm font-semibold">
                {{ t('automation.rules-engine-definition.EditorActions') }}
              </h3>
              <button
                data-testid="add-action"
                type="button"
                [disabled]="!canEditStructure()"
                variant="outline"
                size="sm"
                hlmBtn
                (click)="addColumn(columnKind.ACTION)"
              >
                <ng-icon name="lucidePlus" />
                {{ t('automation.rules-engine-definition.EditorAddAction') }}
              </button>
            </div>

            @for (column of actionViews(); track column.id; let first = $first; let last = $last) {
              <ng-container
                *ngTemplateOutlet="
                  columnCard;
                  context: { $implicit: column, first: first, last: last }
                "
              />
            }
          </section>
        </div>
      </section>

      <ng-template
        #columnCard
        let-column
        let-first="first"
        let-last="last"
      >
        <div
          size="sm"
          hlmCard
        >
          <div
            class="flex flex-col gap-3"
            hlmCardContent
          >
            <div class="flex items-center gap-2">
              <span class="text-sm font-medium">
                {{
                  column.label ||
                    (column.isAction
                      ? t('automation.rules-engine-definition.ActionIncomplete')
                      : t('automation.rules-engine-definition.ConditionIncomplete'))
                }}
              </span>
              <div class="ml-auto flex gap-1">
                <button
                  type="button"
                  [attr.aria-label]="
                    t('automation.rules-engine-definition.EditorMoveColumnEarlier', {
                      label: column.name,
                    })
                  "
                  [disabled]="!canEditStructure() || first"
                  variant="ghost"
                  size="icon-xs"
                  hlmBtn
                  (click)="moveColumn(column.id, -1)"
                >
                  <ng-icon name="lucideChevronUp" />
                </button>
                <button
                  type="button"
                  [attr.aria-label]="
                    t('automation.rules-engine-definition.EditorMoveColumnLater', {
                      label: column.name,
                    })
                  "
                  [disabled]="!canEditStructure() || last"
                  variant="ghost"
                  size="icon-xs"
                  hlmBtn
                  (click)="moveColumn(column.id, 1)"
                >
                  <ng-icon name="lucideChevronDown" />
                </button>
                <button
                  type="button"
                  [attr.aria-label]="
                    t('automation.rules-engine-definition.EditorRemoveColumn', {
                      label: column.name,
                    })
                  "
                  [disabled]="!canEditStructure()"
                  variant="ghost"
                  size="icon-xs"
                  hlmBtn
                  (click)="removeColumn(column.id)"
                >
                  <ng-icon name="lucideTrash2" />
                </button>
              </div>
            </div>

            @if (column.isAction) {
              <div hlmField>
                <label
                  [for]="idOf('type-' + column.id)"
                  hlmFieldLabel
                >
                  {{ t('automation.rules-engine-definition.EditorActionType') }}
                </label>
                <hlm-native-select
                  [aria-invalid]="hasIssue('COLUMN_INCOMPLETE', column.id)"
                  [disabled]="!canEditStructure()"
                  [selectId]="idOf('type-' + column.id)"
                  [value]="column.actionTypeId ?? ''"
                  (valueChange)="setActionType(column.id, $event)"
                >
                  <option
                    [selected]="!column.actionTypeId"
                    value=""
                    hlmNativeSelectOption
                  >
                    {{ t('automation.rules-engine-definition.EditorSelect') }}
                  </option>
                  @for (actionType of catalog().actionTypes; track actionType.id) {
                    <option
                      [selected]="actionType.id === column.actionTypeId"
                      [value]="actionType.id"
                      hlmNativeSelectOption
                    >
                      {{ actionType.label }}
                    </option>
                  }
                </hlm-native-select>
              </div>
            } @else {
              <div class="grid gap-3 md:grid-cols-2">
                <div hlmField>
                  <label
                    [for]="idOf('field-' + column.id)"
                    hlmFieldLabel
                  >
                    {{ t('automation.rules-engine-definition.EditorField') }}
                  </label>
                  <hlm-native-select
                    [aria-invalid]="hasIssue('COLUMN_INCOMPLETE', column.id)"
                    [disabled]="!canEditStructure()"
                    [selectId]="idOf('field-' + column.id)"
                    [value]="column.fieldId ?? ''"
                    (valueChange)="setField(column.id, $event)"
                  >
                    <option
                      [selected]="!column.fieldId"
                      value=""
                      hlmNativeSelectOption
                    >
                      {{ t('automation.rules-engine-definition.EditorSelect') }}
                    </option>
                    @for (field of catalog().fields; track field.id) {
                      <option
                        [selected]="field.id === column.fieldId"
                        [value]="field.id"
                        hlmNativeSelectOption
                      >
                        {{ field.label }}
                      </option>
                    }
                  </hlm-native-select>
                </div>
                <div hlmField>
                  <label
                    [for]="idOf('operator-' + column.id)"
                    hlmFieldLabel
                  >
                    {{ t('automation.rules-engine-definition.EditorOperator') }}
                  </label>
                  <hlm-native-select
                    [aria-invalid]="
                      hasIssue('COLUMN_INCOMPLETE', column.id) ||
                      hasIssue('OPERATOR_TYPE_MISMATCH', column.id)
                    "
                    [disabled]="!canEditStructure()"
                    [selectId]="idOf('operator-' + column.id)"
                    [value]="column.operatorId ?? ''"
                    (valueChange)="setOperator(column.id, $event)"
                  >
                    <option
                      [selected]="!column.operatorId"
                      value=""
                      hlmNativeSelectOption
                    >
                      {{ t('automation.rules-engine-definition.EditorSelect') }}
                    </option>
                    @for (
                      operator of operatorsOf(column.fieldId, column.operatorId);
                      track operator.id
                    ) {
                      <option
                        [selected]="operator.id === column.operatorId"
                        [value]="operator.id"
                        hlmNativeSelectOption
                      >
                        {{ operator.label }}
                      </option>
                    }
                  </hlm-native-select>
                </div>
              </div>
              @if (column.canRestrict) {
                <div hlmField>
                  <label
                    [for]="idOf('allowed-' + column.id)"
                    hlmFieldLabel
                  >
                    {{ t('automation.rules-engine-definition.EditorAllowedValues') }}
                  </label>
                  <au-string-list
                    [disabled]="!canEditStructure()"
                    [inputId]="idOf('allowed-' + column.id)"
                    [label]="t('automation.rules-engine-definition.EditorAllowedValues')"
                    [translations]="{
                      emptyList: t('StringList.EmptyList'),
                      add: t('StringList.Add'),
                      view: t('StringList.View'),
                      description: t('StringList.Description'),
                      descriptionBulk: t('StringList.DescriptionBulk'),
                      searchPlaceholder: t('StringList.SearchPlaceholder'),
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
                        n === 1
                          ? t('StringList.AddedOne', { n: n })
                          : t('StringList.AddedOther', { n: n }),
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
                      moved: (position, total) =>
                        t('StringList.Moved', { position: position, total: total }),
                    }"
                    [value]="column.allowedValues ?? []"
                    [separators]="allowedValueSeparators"
                    mode="dialog"
                    (valueChange)="setAllowedValues(column.id, $event)"
                  />
                </div>
              }
            }
          </div>
        </div>
      </ng-template>

      <section
        [attr.aria-labelledby]="idOf('rules-title')"
        data-block="rules"
        hlmCard
      >
        <div
          class="flex flex-col gap-4"
          hlmCardContent
        >
          <div class="flex items-center justify-between gap-2">
            <h2
              class="text-base font-semibold"
              [id]="idOf('rules-title')"
            >
              {{ t('automation.rules-engine-definition.EditorRules') }}
            </h2>
            @if (working().columns.length > 0) {
              <button
                data-testid="add-row"
                type="button"
                [disabled]="!canEditRows()"
                variant="outline"
                size="sm"
                hlmBtn
                (click)="addRow()"
              >
                <ng-icon name="lucidePlus" />
                {{ t('automation.rules-engine-definition.EditorAddRow') }}
              </button>
            }
          </div>

          @if (working().columns.length === 0) {
            <p class="text-muted-foreground text-sm">
              {{ t('automation.rules-engine-definition.EditorNoColumns') }}
            </p>
          } @else if (working().rows.length === 0) {
            <p class="text-muted-foreground text-sm">
              {{ t('automation.rules-engine-definition.EditorNoRows') }}
            </p>
          } @else {
            <div hlmTableContainer>
              <table hlmTable>
                <thead hlmTHead>
                  <tr hlmTr>
                    <th hlmTh>
                      {{ t('automation.rules-engine-definition.EditorRowActiveHeader') }}
                    </th>
                    <th hlmTh>
                      {{ t('automation.rules-engine-definition.EditorRowStopsHeader') }}
                    </th>
                    @for (column of columnViews(); track column.id) {
                      <th hlmTh>
                        {{
                          column.label ||
                            (column.isAction
                              ? t('automation.rules-engine-definition.ActionIncomplete')
                              : t('automation.rules-engine-definition.ConditionIncomplete'))
                        }}
                      </th>
                    }
                    <th hlmTh></th>
                  </tr>
                </thead>
                <tbody hlmTBody>
                  @for (row of working().rows; track row.id; let index = $index) {
                    <tr hlmTr>
                      <td hlmTd>
                        <hlm-switch
                          [aria-label]="
                            t('automation.rules-engine-definition.EditorRowActive', {
                              position: index + 1,
                            })
                          "
                          [checked]="row.isActive"
                          [disabled]="!canEditRows()"
                          (checkedChange)="setActive(row.id, $event)"
                        />
                      </td>
                      <td hlmTd>
                        <hlm-switch
                          [aria-label]="
                            t('automation.rules-engine-definition.EditorRowStops', {
                              position: index + 1,
                            })
                          "
                          [checked]="row.isStopsEvaluation"
                          [disabled]="!canEditRows()"
                          (checkedChange)="setStopsEvaluation(row.id, $event)"
                        />
                      </td>
                      @for (
                        column of working().columns;
                        track column.id;
                        let columnIndex = $index
                      ) {
                        <td hlmTd>
                          <automation-rules-engine-definition-cell
                            [ariaLabel]="
                              t('automation.rules-engine-definition.EditorIssueLocation', {
                                row: index + 1,
                                column:
                                  columnViews()[columnIndex].label ||
                                  (columnViews()[columnIndex].isAction
                                    ? t('automation.rules-engine-definition.ActionIncomplete')
                                    : t('automation.rules-engine-definition.ConditionIncomplete')),
                              })
                            "
                            [catalog]="catalog()"
                            [cell]="row.cells[column.id]"
                            [column]="column"
                            [disabled]="!canEditRows()"
                            [entityId]="working().entityId"
                            [issues]="issuesOf(row.id, column.id)"
                            [loadOptions]="loadOptions()"
                            (cellChange)="setCell(row.id, column.id, $event)"
                          />
                        </td>
                      }
                      <td hlmTd>
                        <button
                          type="button"
                          class="border-muted-foreground/40 hover:border-muted-foreground mr-1 size-5 rounded-full border text-xs transition-colors hover:bg-transparent"
                          [attr.aria-label]="
                            t('automation.rules-engine-definition.EditorMoveRowEarlier', {
                              position: index + 1,
                            })
                          "
                          [disabled]="!canEditRows() || $first"
                          variant="ghost"
                          size="icon-xs"
                          hlmBtn
                          (click)="moveRow(index, -1)"
                        >
                          <ng-icon name="lucideChevronUp" />
                        </button>
                        <button
                          type="button"
                          class="border-muted-foreground/40 hover:border-muted-foreground size-5 rounded-full border text-xs transition-colors hover:bg-transparent"
                          [attr.aria-label]="
                            t('automation.rules-engine-definition.EditorMoveRowLater', {
                              position: index + 1,
                            })
                          "
                          [disabled]="!canEditRows() || $last"
                          variant="ghost"
                          size="icon-xs"
                          hlmBtn
                          (click)="moveRow(index, 1)"
                        >
                          <ng-icon name="lucideChevronDown" />
                        </button>
                        <button
                          type="button"
                          class="bg-muted-foreground/30 text-foreground hover:bg-muted-foreground/50 ml-4 size-5 rounded-full text-xs transition-colors"
                          [attr.aria-label]="
                            t('automation.rules-engine-definition.EditorRemoveRow', {
                              position: index + 1,
                            })
                          "
                          [disabled]="!canEditRows()"
                          variant="ghost"
                          size="icon-xs"
                          hlmBtn
                          (click)="removeRow(row.id)"
                        >
                          <ng-icon name="lucideTrash2" />
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </section>

      @if (issueViews().length > 0) {
        <div
          variant="destructive"
          hlmAlert
        >
          <h4 hlmAlertTitle>{{ t('automation.rules-engine-definition.EditorIssuesTitle') }}</h4>
          <div hlmAlertDescription>
            <ul class="list-disc ps-4">
              @for (issue of issueViews(); track $index) {
                <li>
                  @if (issue.rowNumber !== null) {
                    {{
                      t('automation.rules-engine-definition.EditorIssueLocation', {
                        row: issue.rowNumber,
                        column:
                          issue.columnLabel ||
                          (issue.isAction
                            ? t('automation.rules-engine-definition.ActionIncomplete')
                            : t('automation.rules-engine-definition.ConditionIncomplete')),
                      })
                    }}:
                  }
                  {{ t('automation.rules-engine-definition.Issues.' + issue.code) }}
                </li>
              }
            </ul>
          </div>
        </div>
      }

      <div class="flex justify-end">
        <button
          data-testid="save"
          type="button"
          [disabled]="saving() || !canSave()"
          hlmBtn
          (click)="onSave()"
        >
          @if (saving()) {
            <hlm-spinner />
            {{ t('automation.rules-engine-definition.EditorSaving') }}
          } @else {
            {{ t('automation.rules-engine-definition.EditorSave') }}
          }
        </button>
      </div>
    </div>
  `,
})
export class RulesEngineDefinitionEditor {
  /** The persisted (or new) definition; a new value restarts the working copy. */
  readonly draft = input.required<DefinitionDraft>();
  readonly catalog = input.required<RulesEngineCatalog>();
  /** Name, columns, allowed values. */
  readonly canEditStructure = input(false, { transform: booleanAttribute });
  /** Cells, the active flag, new and deleted rows. */
  readonly canEditRows = input(false, { transform: booleanAttribute });
  readonly saving = input(false, { transform: booleanAttribute });
  readonly loadOptions = input.required<RulesEngineOptionsLoader>();

  readonly save = output<DefinitionDraft>();
  readonly draftChange = output<DefinitionDraft>();

  protected readonly columnKind = ColumnKind;
  /** Allowed values may contain commas and semicolons: only a line break separates entries. */
  protected readonly allowedValueSeparators = /\n+/;
  private readonly idPrefix = `rules-engine-editor-${nextId++}`;

  protected readonly working = linkedSignal(() => this.draft());
  /** Issues stay hidden until the first Save attempt, then follow every edit. */
  private readonly showIssues = signal(false);

  protected readonly canSave = computed(() => this.canEditStructure() || this.canEditRows());

  protected readonly columnViews = computed(() => {
    const catalog = this.catalog();

    return this.working().columns.map((column) => {
      const field = catalog.fields.find((candidate) => candidate.id === column.fieldId);
      const operator = catalog.operators.find((candidate) => candidate.id === column.operatorId);
      const label = columnLabel(column, catalog);

      return {
        ...column,
        label,
        // Names the column for assistive technology even before it has picked everything.
        name: label || column.id,
        isAction: column.kind === ColumnKind.ACTION,
        canRestrict:
          !!field && !!operator && canRestrictValues(field.valueType, operator.valueKind),
      };
    });
  });

  protected readonly conditionViews = computed(() =>
    this.columnViews().filter((column) => !column.isAction),
  );
  protected readonly actionViews = computed(() =>
    this.columnViews().filter((column) => column.isAction),
  );

  private readonly issues = computed(() =>
    this.showIssues() ? validateDraft(this.working(), this.catalog()) : [],
  );

  protected readonly issueViews = computed(() => {
    const { columns, rows } = this.working();
    const views = this.columnViews();

    return this.issues().map((issue) => ({
      code: issue.code,
      rowNumber: issue.rowId ? rows.findIndex((row) => row.id === issue.rowId) + 1 : null,
      columnLabel: views[columns.findIndex((column) => column.id === issue.columnId)]?.label ?? '',
      isAction:
        views[columns.findIndex((column) => column.id === issue.columnId)]?.isAction ?? false,
    }));
  });

  protected idOf(part: string): string {
    return `${this.idPrefix}-${part}`;
  }

  protected hasIssue(code: string, columnId?: string): boolean {
    return this.issues().some(
      (issue) => issue.code === code && (columnId === undefined || issue.columnId === columnId),
    );
  }

  /** The operators that accept the field's type plus the one held; every one while no field. */
  protected operatorsOf(fieldId: string | null, heldOperatorId: string | null) {
    return operatorsForField(this.catalog(), fieldId, heldOperatorId);
  }

  protected issuesOf(rowId: string, columnId: string) {
    return this.issues().filter((issue) => issue.rowId === rowId && issue.columnId === columnId);
  }

  // ─── structure ─────────────────────────────────────────────────────────

  protected setName(event: Event): void {
    const name = (event.target as HTMLInputElement).value;

    this.edit((draft) => ({ ...draft, name }));
  }

  /* #region AI customizations */
  protected setDescription(event: Event): void {
    const description = (event.target as HTMLTextAreaElement).value;

    this.edit((draft) => ({ ...draft, description }));
  }
  /* #endregion AI customizations */

  protected addColumn(kind: ColumnKind): void {
    const column: DraftColumn = {
      id: crypto.randomUUID(),
      kind,
      fieldId: null,
      operatorId: null,
      actionTypeId: null,
      allowedValues: null,
    };

    this.edit((draft) => ({ ...draft, columns: groupColumns([...draft.columns, column]) }));
  }

  protected removeColumn(columnId: string): void {
    this.edit((draft) => ({
      ...draft,
      columns: draft.columns.filter((column) => column.id !== columnId),
      rows: draft.rows.map((row) => ({ ...row, cells: withoutKey(row.cells, columnId) })),
    }));
  }

  /** Moves within the column's own section: a condition never crosses into the actions. */
  protected moveColumn(columnId: string, step: -1 | 1): void {
    this.edit((draft) => {
      const kind = draft.columns.find((column) => column.id === columnId)?.kind;
      const section = draft.columns.filter((column) => column.kind === kind);
      const from = section.findIndex((column) => column.id === columnId);
      const to = from + step;

      if (to < 0 || to >= section.length) {
        return draft;
      }

      const others = draft.columns.filter((column) => column.kind !== kind);

      return { ...draft, columns: groupColumns([...moveItem(section, from, to), ...others]) };
    });
  }

  /** A new field has its own value type: the old cells and allowed values mean nothing to it. */
  protected setField(columnId: string, fieldId: string | null | undefined): void {
    this.retarget(columnId, { fieldId: fieldId || null, allowedValues: null }, true);
  }

  /**
   * Cells are voided when the value kind changes (`NONE`, `SINGLE`, `LIST`: a single value is not a
   * list). Allowed values still restrict each element across `SINGLE` and `LIST`, so only `NONE`
   * drops them.
   */
  protected setOperator(columnId: string, operatorId: string | null | undefined): void {
    const operators = this.catalog().operators;
    const before = this.working().columns.find((column) => column.id === columnId)?.operatorId;
    const kindBefore = operators.find((operator) => operator.id === before)?.valueKind;
    const kindAfter = operators.find((operator) => operator.id === operatorId)?.valueKind;
    const reshaped = kindBefore !== kindAfter;

    this.retarget(
      columnId,
      {
        operatorId: operatorId || null,
        ...(kindAfter === ValueKind.NONE ? { allowedValues: null } : {}),
      },
      reshaped,
    );
  }

  protected setActionType(columnId: string, actionTypeId: string | null | undefined): void {
    this.retarget(columnId, { actionTypeId: actionTypeId || null }, true);
  }

  /** An emptied list is no restriction at all: `null`, never an empty list the server rejects. */
  protected setAllowedValues(columnId: string, values: string[]): void {
    this.retarget(columnId, { allowedValues: values.length > 0 ? values : null }, false);
  }

  // ─── rows ──────────────────────────────────────────────────────────────

  protected addRow(): void {
    const row: DraftRow = {
      id: crypto.randomUUID(),
      isActive: true,
      isStopsEvaluation: false,
      cells: {},
    };

    this.edit((draft) => ({ ...draft, rows: [...draft.rows, row] }));
  }

  protected moveRow(index: number, step: -1 | 1): void {
    this.edit((draft) => ({ ...draft, rows: moveItem(draft.rows, index, index + step) }));
  }

  protected removeRow(rowId: string): void {
    this.edit((draft) => ({ ...draft, rows: draft.rows.filter((row) => row.id !== rowId) }));
  }

  protected setActive(rowId: string, isActive: boolean): void {
    this.patchRow(rowId, (row) => ({ ...row, isActive }));
  }

  protected setStopsEvaluation(rowId: string, isStopsEvaluation: boolean): void {
    this.patchRow(rowId, (row) => ({ ...row, isStopsEvaluation }));
  }

  /** `undefined` is an absent cell: its key leaves the row. */
  protected setCell(rowId: string, columnId: string, cell: DraftCell | undefined): void {
    this.patchRow(rowId, (row) => ({
      ...row,
      cells: cell ? { ...row.cells, [columnId]: cell } : withoutKey(row.cells, columnId),
    }));
  }

  protected onSave(): void {
    this.showIssues.set(true);

    if (validateDraft(this.working(), this.catalog()).length === 0) {
      this.save.emit(this.working());
    }
  }

  // ─── internals ─────────────────────────────────────────────────────────

  private edit(change: (draft: DefinitionDraft) => DefinitionDraft): void {
    this.working.update(change);
    this.draftChange.emit(this.working());
  }

  private patchRow(rowId: string, change: (row: DraftRow) => DraftRow): void {
    this.edit((draft) => ({
      ...draft,
      rows: draft.rows.map((row) => (row.id === rowId ? change(row) : row)),
    }));
  }

  private retarget(columnId: string, patch: Partial<DraftColumn>, clearCells: boolean): void {
    this.edit((draft) => ({
      ...draft,
      columns: draft.columns.map((column) =>
        column.id === columnId ? { ...column, ...patch } : column,
      ),
      rows: clearCells
        ? draft.rows.map((row) => ({ ...row, cells: withoutKey(row.cells, columnId) }))
        : draft.rows,
    }));
  }
}
