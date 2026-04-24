import {
  ChangeDetectionStrategy,
  Component,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  FlexRenderDirective,
  flexRenderComponent,
  type Table,
} from '@tanstack/angular-table';
import { useDataTable } from '../data-table';
import type { DataTableColumnDef } from '../data-table/types';
import { GridElementsManagerActionsCell } from './grid-elements-manager-actions-cell.component';

/**
 * One-to-many child-list editor. Renders the current array of children as a
 * table with Add / Edit / Delete buttons. Purely events-driven: the component
 * does NOT open a form to add or edit — it emits `addRequested` and
 * `editRequested(row)` and the host orchestrates the form (typically in its
 * own `<hlm-dialog>` with the child aggregate's form-body). Delete is the
 * only flow the component owns end-to-end: it opens a confirmation
 * `<hlm-alert-dialog>` and, on confirm, emits both `deleteRequested(row)` and
 * `valueChange(value.filter(r => r !== row))`.
 *
 * The child `T` is expected to be a full aggregate (not a pivot) with an
 * optional `id` — newly-added rows have no id until the parent form persists.
 *
 * @example
 * <aurora-grid-elements-manager
 *   [value]="form.controls.lines.value ?? []"
 *   [columns]="lineColumns"
 *   label="Invoice lines"
 *   (valueChange)="form.controls.lines.setValue($event)"
 *   (addRequested)="openLineForm(null)"
 *   (editRequested)="openLineForm($event)"
 * />
 */
@Component({
  selector: 'aurora-grid-elements-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIcon,
    FlexRenderDirective,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmIconImports,
    HlmSpinnerImports,
    HlmTableImports,
  ],
  providers: [provideIcons({ lucidePlus })],
  host: { class: 'block' },
  template: `
    <div class="space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold">{{ label() }}</h3>
        <button
          class="gap-1"
          [disabled]="disabled()"
          hlmBtn
          size="sm"
          variant="outline"
          (click)="onAdd()"
        >
          <ng-icon
            name="lucidePlus"
            hlm
            size="sm"
          />
          {{ addLabel() }}
        </button>
      </div>

      <div class="w-full overflow-auto rounded-md border">
        <table hlmTable>
          <thead
            class="bg-muted"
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
                    class="h-20 text-center"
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
    </div>

    <hlm-alert-dialog>
      <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
        <hlm-alert-dialog-header>
          <h2 hlmAlertDialogTitle>{{ deleteConfirmTitle() }}</h2>
          <p hlmAlertDialogDescription>{{ deleteConfirmMessage() }}</p>
        </hlm-alert-dialog-header>
        <hlm-alert-dialog-footer>
          <button
            hlmAlertDialogCancel
            (click)="ctx.close()"
          >
            {{ cancelLabel() }}
          </button>
          <button
            class="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            hlmAlertDialogAction
            (click)="onDeleteConfirmed(); ctx.close()"
          >
            {{ confirmDeleteLabel() }}
          </button>
        </hlm-alert-dialog-footer>
      </hlm-alert-dialog-content>
    </hlm-alert-dialog>
  `,
})
export class GridElementsManagerComponent<T extends { id?: string }> implements OnInit {
  readonly value = input<T[]>([]);
  readonly columns = input.required<DataTableColumnDef<T>[]>();
  readonly label = input<string>('');
  readonly addLabel = input<string>('Add');
  readonly loading = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly emptyMessage = input<string>('No items');
  readonly deleteConfirmTitle = input<string>('Confirm delete');
  readonly deleteConfirmMessage = input<string>('This action cannot be undone.');
  readonly confirmDeleteLabel = input<string>('Delete');
  readonly cancelLabel = input<string>('Cancel');
  readonly editAriaLabel = input<string>('Edit');
  readonly deleteAriaLabel = input<string>('Delete');

  readonly valueChange = output<T[]>();
  readonly addRequested = output<void>();
  readonly editRequested = output<T>();
  readonly deleteRequested = output<T>();

  private readonly deleteDialog = viewChild.required(HlmAlertDialog);

  protected effectiveColumns: DataTableColumnDef<T>[] = [];
  protected table!: Table<T>;

  private readonly rowToDelete = signal<T | null>(null);

  ngOnInit(): void {
    this.effectiveColumns = [
      ...this.columns(),
      {
        id: 'actions',
        size: 80,
        enableHiding: false,
        enableSorting: false,
        header: '',
        cell: () =>
          flexRenderComponent(GridElementsManagerActionsCell<T>, {
            inputs: {
              onEdit: (row: T) => this.handleEdit(row),
              onDelete: (row: T) => this.handleDelete(row),
              editAriaLabel: this.editAriaLabel(),
              deleteAriaLabel: this.deleteAriaLabel(),
            },
          }),
      },
    ];

    this.table = useDataTable<T>({
      data: () => this.value(),
      columns: this.effectiveColumns,
    }).table;
  }

  protected onAdd(): void {
    this.addRequested.emit();
  }

  private handleEdit(row: T): void {
    this.editRequested.emit(row);
  }

  private handleDelete(row: T): void {
    this.rowToDelete.set(row);
    this.deleteDialog().open();
  }

  protected onDeleteConfirmed(): void {
    const row = this.rowToDelete();
    if (!row) return;
    this.deleteRequested.emit(row);
    this.valueChange.emit(this.value().filter((r) => r !== row));
    this.rowToDelete.set(null);
  }
}
