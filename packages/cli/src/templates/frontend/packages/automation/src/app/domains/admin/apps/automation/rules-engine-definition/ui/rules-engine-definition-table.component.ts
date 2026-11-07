import { CdkDrag, CdkDragHandle, CdkDropList, type CdkDragDrop } from '@angular/cdk/drag-drop';
import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGripVertical, lucidePencil, lucideTrash2 } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { AutomationRulesEngineDefinitionColumnKindEnum } from '@src/src/app/aurora.types';
import {
  cellDisplayText,
  columnLabel,
  groupColumns,
  type DefinitionDraft,
  type OptionLabelLookup,
  type RulesEngineCatalog,
} from '../data-access';

export interface RulesEngineRowDrop {
  previousIndex: number;
  currentIndex: number;
}

/**
 * Read-only compact decision table of one definition. It renders the drag handles and reports
 * where a row was dropped; moving the list and persisting it belongs to the container, which
 * also owns the drop list of the definitions this table's definition handle belongs to.
 */
@Component({
  selector: 'automation-rules-engine-definition-table',
  providers: [
    provideTranslocoScope('automation'),
    provideIcons({ lucideGripVertical, lucidePencil, lucideTrash2 }),
  ],
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    TranslocoDirective,
    NgIcon,
    HlmBadgeImports,
    HlmButtonImports,
    HlmTableImports,
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'automation'"
      class="flex flex-col gap-2"
    >
      <div class="flex items-center gap-2">
        @if (canEditStructure()) {
          <button
            data-testid="definition-handle"
            type="button"
            class="cursor-grab"
            [attr.aria-label]="
              t('automation.rules-engine-definition.TableDragDefinition', {
                name: displayName() ?? t('automation.rules-engine-definition.TableUntitled'),
              })
            "
            variant="ghost"
            size="icon-xs"
            cdkDragHandle
            hlmBtn
            (keydown.arrowup)="shiftDefinition($event, -1)"
            (keydown.arrowdown)="shiftDefinition($event, 1)"
          >
            <ng-icon name="lucideGripVertical" />
          </button>
        }
        <h2 class="text-base font-semibold">
          {{ displayName() ?? t('automation.rules-engine-definition.TableUntitled') }}
        </h2>
        <div class="ml-auto flex items-center gap-1">
          <button
            type="button"
            [attr.aria-label]="
              t('automation.rules-engine-definition.TableEdit', {
                name: displayName() ?? t('automation.rules-engine-definition.TableUntitled'),
              })
            "
            variant="ghost"
            size="icon-sm"
            hlmBtn
            (click)="edit.emit()"
          >
            <ng-icon name="lucidePencil" />
          </button>
          @if (canEditStructure()) {
            <button
              type="button"
              [attr.aria-label]="
                t('automation.rules-engine-definition.TableRemove', {
                  name: displayName() ?? t('automation.rules-engine-definition.TableUntitled'),
                })
              "
              variant="ghost"
              size="icon-sm"
              hlmBtn
              (click)="remove.emit()"
            >
              <ng-icon name="lucideTrash2" />
            </button>
          }
        </div>
      </div>

      <!-- #region AI customizations -->
      @if (description(); as text) {
        <p
          data-testid="definition-description"
          class="text-muted-foreground text-sm whitespace-pre-line"
          [textContent]="text"
        ></p>
      }
      <!-- #endregion AI customizations -->

      <div hlmTableContainer>
        <table hlmTable>
          <thead hlmTHead>
            <tr hlmTr>
              @if (canEditRows()) {
                <th hlmTh>
                  <span class="sr-only">
                    {{ t('automation.rules-engine-definition.TableReorder') }}
                  </span>
                </th>
              }
              @for (column of view().columns; track column.id) {
                <th
                  [attr.data-group-start]="column.startsActions ? '' : null"
                  [class]="column.startsActions ? groupDivider : ''"
                  hlmTh
                >
                  {{
                    column.label ||
                      (column.isAction
                        ? t('automation.rules-engine-definition.ActionIncomplete')
                        : t('automation.rules-engine-definition.ConditionIncomplete'))
                  }}
                  @if (column.isAction) {
                    <span
                      variant="outline"
                      hlmBadge
                    >
                      {{ t('automation.rules-engine-definition.TableAction') }}
                    </span>
                  }
                </th>
              }
              <th hlmTh>
                <span class="sr-only">
                  {{ t('automation.rules-engine-definition.TableStatus') }}
                </span>
              </th>
            </tr>
          </thead>
          <tbody
            [cdkDropListDisabled]="!canEditRows()"
            hlmTBody
            cdkDropList
            (cdkDropListDropped)="onDrop($event)"
          >
            @for (row of view().rows; track row.id; let index = $index) {
              <tr
                [attr.data-inactive]="row.isActive ? null : ''"
                [class.opacity-60]="!row.isActive"
                cdkDrag
                hlmTr
              >
                @if (canEditRows()) {
                  <td hlmTd>
                    <button
                      type="button"
                      class="cursor-grab"
                      [attr.aria-label]="
                        t('automation.rules-engine-definition.TableDragRow', {
                          position: index + 1,
                        })
                      "
                      variant="ghost"
                      size="icon-xs"
                      cdkDragHandle
                      hlmBtn
                      (keydown.arrowup)="shiftRow($event, index, -1)"
                      (keydown.arrowdown)="shiftRow($event, index, 1)"
                    >
                      <ng-icon name="lucideGripVertical" />
                    </button>
                  </td>
                }
                @for (cell of row.cells; track $index) {
                  <td
                    [class]="cell.startsActions ? groupDivider : ''"
                    hlmTd
                  >
                    @if (cell.text !== '') {
                      {{ cell.text }}
                    } @else {
                      <span class="text-muted-foreground">
                        {{
                          cell.isAction
                            ? t('automation.rules-engine-definition.CellNoAction')
                            : t('automation.rules-engine-definition.CellAnyValue')
                        }}
                      </span>
                    }
                  </td>
                }
                <td hlmTd>
                  <div class="flex flex-wrap gap-1">
                    @if (!row.isActive) {
                      <span
                        variant="secondary"
                        hlmBadge
                      >
                        {{ t('automation.rules-engine-definition.TableInactive') }}
                      </span>
                    }
                    @if (row.isStopsEvaluation) {
                      <span
                        variant="outline"
                        hlmBadge
                      >
                        {{ t('automation.rules-engine-definition.TableStopsEvaluation') }}
                      </span>
                    }
                  </div>
                </td>
              </tr>
            } @empty {
              <tr hlmTr>
                <td
                  class="text-muted-foreground"
                  [attr.colspan]="view().columns.length + (canEditRows() ? 2 : 1)"
                  hlmTd
                >
                  {{ t('automation.rules-engine-definition.TableNoRows') }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class RulesEngineDefinitionTable {
  readonly definition = input.required<DefinitionDraft>();
  readonly catalog = input.required<RulesEngineCatalog>();
  /** Resolves a stored option code to its label; unresolved codes show as they are. */
  readonly labelOf = input<OptionLabelLookup>(() => undefined);
  /** Shows the definition handle and the remove button. */
  readonly canEditStructure = input(false, { transform: booleanAttribute });
  /** Shows the row handles. */
  readonly canEditRows = input(false, { transform: booleanAttribute });

  readonly edit = output<void>();
  readonly remove = output<void>();
  readonly rowDrop = output<RulesEngineRowDrop>();
  /** A keyboard move of the definition: the container reorders and persists it. */
  readonly definitionShift = output<-1 | 1>();

  /** Separates the conditions (left) from the actions (right). */
  protected readonly groupDivider = 'border-l-2 border-border';

  protected readonly displayName = computed(() => this.definition().name.trim() || null);

  /* #region AI customizations */
  protected readonly description = computed(() => this.definition().description.trim() || null);
  /* #endregion AI customizations */

  protected readonly view = computed(() => {
    const { rows } = this.definition();
    const columns = groupColumns(this.definition().columns);
    const firstAction = columns.findIndex(
      (column) => column.kind === AutomationRulesEngineDefinitionColumnKindEnum.ACTION,
    );
    const catalog = this.catalog();
    const labelOf = this.labelOf();

    return {
      columns: columns.map((column, index) => ({
        id: column.id,
        startsActions: index === firstAction,
        label: columnLabel(column, catalog),
        isAction: column.kind === AutomationRulesEngineDefinitionColumnKindEnum.ACTION,
      })),
      rows: rows.map((row) => ({
        id: row.id,
        isActive: row.isActive,
        isStopsEvaluation: row.isStopsEvaluation,
        cells: columns.map((column, index) => ({
          startsActions: index === firstAction,
          text: cellDisplayText(row.cells[column.id], column, catalog, labelOf),
          isAction: column.kind === AutomationRulesEngineDefinitionColumnKindEnum.ACTION,
        })),
      })),
    };
  });

  protected onDrop(event: CdkDragDrop<unknown>): void {
    if (event.previousIndex !== event.currentIndex) {
      this.rowDrop.emit({ previousIndex: event.previousIndex, currentIndex: event.currentIndex });
    }
  }

  protected shiftRow(event: Event, index: number, step: -1 | 1): void {
    // The arrows must not scroll the page while they move the row.
    event.preventDefault();

    const target = index + step;

    if (target >= 0 && target < this.definition().rows.length) {
      this.rowDrop.emit({ previousIndex: index, currentIndex: target });
    }
  }

  protected shiftDefinition(event: Event, step: -1 | 1): void {
    event.preventDefault();
    this.definitionShift.emit(step);
  }
}
