import { Component, computed, input, model, OnInit, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { BrnFieldControl, provideBrnLabelable } from '@spartan-ng/brain/field';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { FlexRenderDirective, type Table } from '@tanstack/angular-table';
import { useDataTable } from '../../composables/presets/use-data-table';
import { TableSearch } from '../data-table';
import type { DataTableColumnDef } from '../data-table/types';

/**
 * Many-to-one selector rendered as a table-dialog. Click the trigger button to
 * open a dialog containing the options as table rows; click a row to pick it.
 * Pure input/output — no `ControlValueAccessor`, no `FormControl` as input.
 * The host is responsible for loading `options` (optionally in response to
 * `searchChange` for server-side filtering).
 *
 * Columns use `DataTableColumnDef<T>` (the same shape as `aurora-data-table`)
 * so consumers can reuse their existing column definitions from list views.
 *
 * @example
 * <aurora-grid-select-element
 *   [inputId]="'clientId'"
 *   [value]="form.controls.clientId.value"
 *   [options]="clients()"
 *   [columns]="clientColumns"
 *   [displayWith]="displayClient"
 *   placeholder="Select client..."
 *   (valueChange)="form.controls.clientId.setValue($event)"
 *   (searchChange)="onClientSearch($event)"
 * />
 */
@Component({
  selector: 'aurora-grid-select-element',
  imports: [
    NgIcon,
    FlexRenderDirective,
    HlmButtonImports,
    HlmDialogImports,
    HlmSpinnerImports,
    HlmTableImports,
    TableSearch,
  ],
  providers: [provideIcons({ lucideChevronDown }), provideBrnLabelable(GridSelectElement)],
  // `BrnFieldControl` is what actually calls `BrnField.registerLabelable()` on init (see
  // `provideBrnLabelable` below) — without it the provider above is inert.
  hostDirectives: [BrnFieldControl],
  host: { class: 'block' },
  template: `
    <hlm-dialog>
      <button
        class="w-full justify-between font-normal"
        [id]="triggerId()"
        [disabled]="disabled()"
        hlmBtn
        hlmDialogTrigger
        variant="outline"
      >
        <span class="truncate">{{ triggerLabel() }}</span>
        <ng-icon
          name="lucideChevronDown"
          class="text-muted-foreground ml-2 text-[length:--spacing(4)]"
        />
      </button>

      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="sm:max-w-2xl"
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
                    [attr.colspan]="columns().length"
                    hlmTd
                  >
                    <hlm-spinner class="text-sm" />
                  </td>
                </tr>
              } @else {
                @for (row of table.getRowModel().rows; track row.id) {
                  <tr
                    class="hover:bg-muted/50 cursor-pointer"
                    hlmTr
                    (click)="onRowSelect(row.original, ctx)"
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
                      [attr.colspan]="columns().length"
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
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class GridSelectElement<T extends { id: string }> implements OnInit {
  private static idSequence = 0;

  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string | null>` and binds via `[formField]` (Signal
  // Forms). The legacy `[value]` + `(valueChange)` binding still works.
  readonly value = model<string | null>(null);
  readonly options = input<T[]>([]);
  readonly columns = input.required<DataTableColumnDef<T>[]>();
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('Select...');
  readonly loading = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly dialogTitle = input<string>('');
  readonly searchPlaceholder = input<string>('Filter...');
  readonly emptyMessage = input<string>('No results');
  readonly displayWith = input<(entity: T) => string>((e) => e.id);

  readonly searchChange = output<string>();

  protected table!: Table<T>;

  // Fallback id for the trigger button when `inputId` is not supplied. `[id]` below is an
  // Angular INPUT binding (not `[attr.id]`) on `hlmDialogTrigger`, so once bound it always drives
  // `BrnDialogTrigger`'s `id` — the directive's own auto-generated default is never reached. An
  // empty fallback here would render `id=""` instead of a valid id, so this mirrors the same
  // counter pattern Spartan's own `BrnDialogTrigger` uses for its default.
  private readonly fallbackTriggerId = `aurora-grid-select-trigger-${++GridSelectElement.idSequence}`;

  protected readonly triggerId = computed<string>(() => this.inputId() || this.fallbackTriggerId);

  /**
   * Registers this component as the ancestor `<hlm-field>`'s `BrnLabelable` (together with
   * `provideBrnLabelable(GridSelectElement)` in `providers` and `BrnFieldControl` in
   * `hostDirectives`). This is what lets a `<label hlmFieldLabel>` inside the SAME `<hlm-field>`
   * resolve its `for` attribute WITHOUT the author having to write a literal `for="..."`:
   * `HlmFieldLabel` composes `HlmLabel` via the hostDirectives SHORTHAND (no `inputs`
   * forwarding), so `BrnLabel.for` is never bindable from that outer selector, and `BrnLabel`
   * falls back to `this._brnField?.labelableId()` — `undefined` when nothing registered here.
   *
   * Publishes `triggerId()` (not just `inputId()`): the trigger button's REAL rendered id is
   * always `triggerId()` (falling back to the generated per-instance id when `inputId` is
   * omitted — see above), so a hand-written `<hlm-field>` around this component with no
   * `inputId` set still gets a label correctly associated to the real button, instead of a
   * `for` that resolves to nothing (code-review finding #3).
   */
  readonly labelableId = computed<string | null>(() => this.triggerId());

  protected readonly selectedEntity = computed<T | null>(() => {
    const current = this.value();
    if (current === null) return null;
    return this.options().find((o) => o.id === current) ?? null;
  });

  protected readonly triggerLabel = computed<string>(() => {
    const selected = this.selectedEntity();
    return selected ? this.displayWith()(selected) : this.placeholder();
  });

  ngOnInit(): void {
    this.table = useDataTable<T>({
      data: () => this.options(),
      columns: this.columns(),
    }).table;
  }

  protected onRowSelect(row: T, ctx: { close: () => void }): void {
    this.value.set(row.id);
    ctx.close();
  }

  protected onSearchChange(value: string): void {
    this.searchChange.emit(value);
  }
}
