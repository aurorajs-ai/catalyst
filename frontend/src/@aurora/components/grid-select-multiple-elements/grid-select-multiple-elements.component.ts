import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  OnInit,
  output,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  FlexRenderDirective,
  flexRenderComponent,
  type RowSelectionState,
  type Table,
} from '@tanstack/angular-table';
import {
  HeadSelectionComponent,
  RowSelectionComponent,
  TableSearchComponent,
  useDataTable,
} from '../data-table';
import type { DataTableColumnDef } from '../data-table/types';

/**
 * Many-to-many selector rendered as a table-dialog with checkbox row selection.
 * Click the trigger to open the dialog; tick/untick rows to build a selection;
 * click Apply to commit, or Cancel to discard. Pure input/output — no
 * `ControlValueAccessor`. The host loads `options` (typically a flat list of
 * every target entity, since cliter pivots today are simple-FK-only).
 *
 * Intermediate selection state lives inside the dialog. On every open, the
 * checked rows are derived from the current `value` array; on Apply, the new
 * selection is emitted via `valueChange`; on Cancel, nothing is emitted.
 *
 * @example
 * <aurora-grid-select-multiple-elements
 *   [value]="form.controls.roleIds.value ?? []"
 *   [options]="roles()"
 *   [columns]="roleColumns"
 *   placeholder="Select roles"
 *   (valueChange)="form.controls.roleIds.setValue($event)"
 *   (searchChange)="onRoleSearch($event)"
 * />
 */
@Component({
  selector: 'aurora-grid-select-multiple-elements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIcon,
    FlexRenderDirective,
    HlmBadgeImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmSpinnerImports,
    HlmTableImports,
    TableSearchComponent,
  ],
  providers: [provideIcons({ lucideChevronDown })],
  host: { class: 'block' },
  template: `
    <hlm-dialog #dialog>
      <button
        class="w-full justify-between font-normal"
        [disabled]="disabled()"
        hlmBtn
        hlmDialogTrigger
        variant="outline"
      >
        <span class="flex items-center gap-2 truncate">
          <span>{{ placeholder() }}</span>
          @if (value().length > 0) {
            <span
              class="shrink-0"
              hlmBadge
              variant="secondary"
            >
              {{ value().length }}
            </span>
          }
        </span>
        <ng-icon
          class="ml-2 text-muted-foreground"
          name="lucideChevronDown"
          hlm
          size="sm"
        />
      </button>

      <hlm-dialog-content
        class="sm:max-w-3xl"
        *hlmDialogPortal="let ctx"
      >
        <hlm-dialog-header>
          <h2 hlmDialogTitle>{{ dialogTitle() || placeholder() }}</h2>
        </hlm-dialog-header>

        <au-table-search
          [placeholder]="searchPlaceholder()"
          (search)="onSearchChange($event)"
        />

        <div class="max-h-[480px] overflow-auto rounded-md border">
          <table hlmTable>
            <thead
              class="bg-muted sticky top-0 z-10"
              hlmTHead
            >
              @for (headerGroup of table.getHeaderGroups(); track headerGroup.id) {
                <tr hlmTr>
                  @for (header of headerGroup.headers; track header.id) {
                    <th
                      [style.width.px]="header.getSize() !== 150 ? header.getSize() : null"
                      [attr.colSpan]="header.colSpan"
                      hlmTh
                    >
                      @if (!header.isPlaceholder) {
                        <ng-container
                          *flexRender="
                            header.column.columnDef.header;
                            props: header.getContext();
                            let headerText
                          "
                        >
                          <div [innerHTML]="headerText"></div>
                        </ng-container>
                      }
                    </th>
                  }
                </tr>
              }
            </thead>
            <tbody hlmTBody>
              @if (loading()) {
                <tr hlmTr>
                  <td
                    class="py-8 text-center"
                    [attr.colspan]="effectiveColumns.length"
                    hlmTd
                  >
                    <hlm-spinner class="text-sm" />
                  </td>
                </tr>
              } @else {
                @for (row of table.getRowModel().rows; track row.id) {
                  <tr hlmTr>
                    @for (cell of row.getVisibleCells(); track cell.id) {
                      <td
                        class="py-2 pr-0 pl-2"
                        hlmTd
                      >
                        <ng-container
                          *flexRender="
                            cell.column.columnDef.cell;
                            props: cell.getContext();
                            let cellText
                          "
                        >
                          <div [innerHTML]="cellText"></div>
                        </ng-container>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr hlmTr>
                    <td
                      class="h-24 text-center"
                      [attr.colspan]="effectiveColumns.length"
                      hlmTd
                    >
                      {{ emptyMessage() }}
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        <hlm-dialog-footer>
          <button
            hlmBtn
            variant="outline"
            (click)="onCancel(ctx)"
          >
            {{ cancelLabel() }}
          </button>
          <button
            hlmBtn
            (click)="onApply(ctx)"
          >
            {{ applyLabel() }}
          </button>
        </hlm-dialog-footer>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class GridSelectMultipleElementsComponent<T extends { id: string }> implements OnInit {
  readonly value = input<string[]>([]);
  readonly options = input<T[]>([]);
  readonly columns = input.required<DataTableColumnDef<T>[]>();
  readonly placeholder = input<string>('Select...');
  readonly loading = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly dialogTitle = input<string>('');
  readonly searchPlaceholder = input<string>('Filter...');
  readonly emptyMessage = input<string>('No results');
  readonly applyLabel = input<string>('Apply');
  readonly cancelLabel = input<string>('Cancel');

  readonly valueChange = output<string[]>();
  readonly searchChange = output<string>();

  private readonly dialog = viewChild.required(HlmDialog);

  protected effectiveColumns: DataTableColumnDef<T>[] = [];
  protected table!: Table<T>;

  protected readonly selectedValueSet = computed(() => new Set(this.value()));

  constructor() {
    // When the dialog opens, seed row-selection state from the committed value.
    effect(() => {
      const state = this.dialog().stateComputed();
      if (state === 'open' && this.table) {
        this.syncSelectionFromValue();
      }
    });
  }

  ngOnInit(): void {
    this.effectiveColumns = [
      {
        id: 'selection',
        size: 50,
        enableHiding: false,
        enableSorting: false,
        header: () => flexRenderComponent(HeadSelectionComponent),
        cell: () => flexRenderComponent(RowSelectionComponent),
      },
      ...this.columns(),
    ];

    this.table = useDataTable<T>({
      data: () => this.options(),
      columns: this.effectiveColumns,
    }).table;
  }

  protected onApply(ctx: { close: () => void }): void {
    const selectedIds = this.table
      .getSelectedRowModel()
      .rows.map((row) => row.original.id);
    this.valueChange.emit(selectedIds);
    ctx.close();
  }

  protected onCancel(ctx: { close: () => void }): void {
    ctx.close();
  }

  protected onSearchChange(value: string): void {
    this.searchChange.emit(value);
  }

  private syncSelectionFromValue(): void {
    if (!this.table) return;
    const committed = this.selectedValueSet();
    const state: RowSelectionState = {};
    this.table.getRowModel().rows.forEach((row) => {
      if (committed.has(row.original.id)) {
        state[row.id] = true;
      }
    });
    this.table.setRowSelection(state);
  }
}
