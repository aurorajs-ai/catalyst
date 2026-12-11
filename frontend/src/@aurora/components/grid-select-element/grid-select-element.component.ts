import { booleanAttribute, Component, computed, input, model, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideX } from '@ng-icons/lucide';
import { BrnFieldControl, provideBrnLabelable } from '@spartan-ng/brain/field';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputGroupButton } from '@spartan-ng/helm/input-group';
import type { DataTableColumnDef, DataTableData, ServerTableState } from '../data-table/types';
import { GridPickDialog } from '../grid-pick-dialog/grid-pick-dialog.component';

/**
 * Many-to-one selector rendered as a trigger button that opens a picker dialog
 * (`au-grid-pick-dialog`, single-pick): click a row to pick it. The component is
 * presentational — the host owns the server-paginated `data` and reacts to
 * `stateChange` (sort, page, search) to fetch the page the dialog shows; the
 * dialog requests its first page when it opens. Typically the host composes
 * `usePaginatedDataTable` and sets its atoms from `stateChange`.
 *
 * `selected` is the linked entity of the record, so the trigger label never
 * depends on the page `data` holds. Columns use `DataTableColumnDef<T>`, the
 * same shape as `au-data-table`.
 *
 * Signal Forms: bind the field with `[formField]` — `value` is a `model()`.
 *
 * @example
 * <au-grid-select-element
 *   [formField]="form.permissionId"
 *   [data]="permissionData()"
 *   [loading]="permissionLoading()"
 *   [columns]="permissionColumns"
 *   [selected]="initial()?.permission"
 *   [displayWith]="displayPermission"
 *   showClear
 *   (stateChange)="onPermissionState($event)"
 * />
 */
@Component({
  selector: 'au-grid-select-element',
  imports: [NgIcon, TranslocoPipe, HlmButtonImports, HlmInputGroupButton, GridPickDialog],
  providers: [provideIcons({ lucideChevronDown, lucideX }), provideBrnLabelable(GridSelectElement)],
  // `BrnFieldControl` is what actually calls `BrnField.registerLabelable()` on init (see
  // `provideBrnLabelable` above) — without it the provider is inert.
  hostDirectives: [BrnFieldControl],
  host: { class: 'group/grid-select relative block' },
  template: `
    <!-- The clear button sits outside the trigger, so the trigger's own hover would end under the
         pointer on the clear button: the group hover keeps the field lightened over the whole box. -->
    <button
      aria-haspopup="dialog"
      type="button"
      class="not-disabled:group-hover/grid-select:bg-muted dark:not-disabled:group-hover/grid-select:bg-input/50 w-full justify-start pr-10 font-normal"
      [attr.aria-expanded]="open()"
      [id]="triggerId()"
      [disabled]="disabled()"
      data-slot="grid-select-trigger"
      hlmBtn
      variant="outline"
      (click)="openDialog()"
    >
      <span class="truncate">{{ triggerLabel() }}</span>
    </button>

    <!-- End slot copied from the Spartan combobox addon (inline-end): a flex box centers the icon,
         never a translate, because hlmBtn's active state rewrites the translate and transition-all
         animates the jump. Chevron and clear button swap inside it, so the trigger never changes. -->
    <div
      class="text-muted-foreground pointer-events-none absolute inset-y-0 end-0 flex items-center pe-1"
    >
      @if (canClear()) {
        <button
          class="pointer-events-auto"
          [attr.aria-label]="'Clear' | transloco"
          data-slot="grid-select-clear"
          hlmInputGroupButton
          size="icon-xs"
          variant="ghost"
          (click)="clear()"
        >
          <ng-icon name="lucideX" />
        </button>
      } @else {
        <span class="flex size-6 items-center justify-center">
          <ng-icon name="lucideChevronDown" />
        </span>
      }
    </div>

    <!-- Created on open, destroyed on close: each open starts at page 0 and the dialog's first
         stateChange is the host's cue to fetch it. -->
    @if (open()) {
      <au-grid-pick-dialog
        [multi]="false"
        [open]="true"
        [data]="dialogData()"
        [columns]="columns()"
        [loading]="dialogLoading()"
        [title]="dialogTitle() || placeholder()"
        [searchPlaceholder]="searchPlaceholder()"
        [emptyMessage]="emptyMessage()"
        (stateChange)="stateChange.emit($event)"
        (linkRequested)="onPick($event)"
        (closed)="open.set(false)"
      />
    }
  `,
})
export class GridSelectElement<T extends { id: string }> {
  private static idSequence = 0;

  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string | null>` and binds via `[formField]` (Signal Forms).
  readonly value = model<string | null>(null);
  readonly data = input<DataTableData<T>>({ count: 0, total: 0, rows: [] });
  readonly columns = input.required<DataTableColumnDef<T>[]>();
  /** The linked entity of the record: labels `value` before the user picks anything. */
  readonly selected = input<T | null | undefined>(null);
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('Select...');
  readonly loading = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly dialogTitle = input<string>('');
  readonly searchPlaceholder = input<string | undefined>(undefined);
  readonly emptyMessage = input<string>('No results');
  readonly displayWith = input<(entity: T) => string>((e) => e.id);
  // Opt-in clear button, for nullable relations whose value the user must be able to unset.
  readonly showClear = input<boolean, unknown>(false, { transform: booleanAttribute });

  readonly stateChange = output<ServerTableState>();

  protected readonly open = signal(false);

  // The `data` page the host held when the dialog opened: it is the previous visit's page (old
  // search or page N), so the dialog must not show it while the first refetch is in flight.
  private readonly openedWith = signal<DataTableData<T> | null>(null);

  private readonly awaitingFirstPage = computed<boolean>(() => this.data() === this.openedWith());

  protected readonly dialogData = computed<DataTableData<T>>(() =>
    this.awaitingFirstPage() ? { count: 0, total: 0, rows: [] } : this.data(),
  );

  protected readonly dialogLoading = computed<boolean>(
    () => this.awaitingFirstPage() || this.loading(),
  );

  // The pick dialog emits ids only, so the row is read from the page the user clicked on.
  private readonly picked = signal<T | null>(null);

  // Fallback id for the trigger button when `inputId` is not supplied, so it is never id-less.
  private readonly fallbackTriggerId = `aurora-grid-select-trigger-${++GridSelectElement.idSequence}`;

  protected readonly triggerId = computed<string>(() => this.inputId() || this.fallbackTriggerId);

  /**
   * Registers this component as the ancestor `<hlm-field>`'s `BrnLabelable` (together with
   * `provideBrnLabelable(GridSelectElement)` in `providers` and `BrnFieldControl` in
   * `hostDirectives`). It lets a `<label hlmFieldLabel>` inside the SAME `<hlm-field>` resolve its
   * `for` with no literal attribute: `BrnLabel` falls back to the field's `labelableId()`, which is
   * `undefined` when nothing registered. Publishes `triggerId()` — the trigger's REAL rendered id,
   * including the generated fallback — so the label stays associated even without `inputId`.
   */
  readonly labelableId = computed<string | null>(() => this.triggerId());

  protected readonly selectedEntity = computed<T | null>(() => {
    const current = this.value();
    if (current === null) return null;
    const picked = this.picked();
    if (picked?.id === current) return picked;
    const linked = this.selected();
    return linked?.id === current ? linked : null;
  });

  protected readonly triggerLabel = computed<string>(() => {
    const entity = this.selectedEntity();
    return entity ? this.displayWith()(entity) : this.placeholder();
  });

  protected readonly canClear = computed<boolean>(
    () => this.showClear() && this.value() !== null && !this.disabled(),
  );

  protected openDialog(): void {
    this.openedWith.set(this.data());
    this.open.set(true);
  }

  protected onPick(ids: string[]): void {
    const id = ids[0];
    this.picked.set(this.data().rows.find((row) => row.id === id) ?? null);
    this.value.set(id);
    this.open.set(false);
  }

  protected clear(): void {
    this.picked.set(null);
    this.value.set(null);
  }
}
