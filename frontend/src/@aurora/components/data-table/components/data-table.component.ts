import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { FlexRenderDirective, type Row, type Table } from '@tanstack/angular-table';

/**
 * Presentational component for a TanStack `<table>`. Owns the scroll wrapper,
 * sticky header, header/row rendering via `*flexRender`, and the empty/loading
 * fallback. Hosts compose the toolbar (search + filters + actions) and the
 * paginator (`<au-table-pagination>`) as siblings — this component is ONLY
 * the table.
 *
 * Loading semantics: rows from `table().getRowModel().rows` render whenever
 * present. The `loading` input only affects the `@empty` fallback (spinner
 * vs empty message). During refetch with existing rows, the OLD rows stay
 * visible until the new rows arrive — this prevents TBODY collapse and
 * page-scroll yanks (see `grid-multi-render-as-shell-section` archive memo).
 *
 * Row-click is opt-in via `[rowClickable]` predicate + `(rowClick)` output.
 * When the predicate returns true for a row, the row gets `cursor-pointer
 * hover:bg-muted` styling; clicks emit `row.original`. Hosts that don't want
 * row-click pass nothing — rows render as static.
 */
@Component({
  selector: 'au-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FlexRenderDirective, HlmSpinnerImports, HlmTableImports],
  host: { class: 'block' },
  template: `
    <div
      class="w-full overflow-auto rounded-md border"
      [style.max-height]="maxHeight()"
    >
      <table hlmTable>
        <thead
          class="bg-muted sticky top-0 z-10"
          hlmTHead
        >
          @for (headerGroup of table().getHeaderGroups(); track headerGroup.id) {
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
          @for (row of table().getRowModel().rows; track row.id) {
            <tr
              [class.cursor-pointer]="rowClickable()(row)"
              [class.hover:bg-muted]="rowClickable()(row)"
              hlmTr
              (click)="onRowClick(row)"
            >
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
                [attr.colspan]="columnCount()"
                hlmTd
              >
                @if (loading()) {
                  <hlm-spinner class="text-sm" />
                } @else {
                  {{ emptyMessage() }}
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class DataTableComponent<T> {
  readonly table = input.required<Table<T>>();
  readonly loading = input<boolean>(false);
  readonly emptyMessage = input<string>('No items');
  readonly rowClickable = input<(row: Row<T>) => boolean>(() => false);
  /** CSS max-height for the scroll wrapper. Defaults to `700px` for full-page
   * lists; dialog hosts pass `480px` to fit inside the modal. */
  readonly maxHeight = input<string>('700px');

  readonly rowClick = output<T>();

  protected readonly columnCount = computed(() => {
    const groups = this.table().getHeaderGroups();
    return groups.length === 0 ? 1 : groups[groups.length - 1].headers.length;
  });

  protected onRowClick(row: Row<T>): void {
    if (!this.rowClickable()(row)) return;
    this.rowClick.emit(row.original);
  }
}
