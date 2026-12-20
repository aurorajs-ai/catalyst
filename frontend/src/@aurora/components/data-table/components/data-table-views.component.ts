import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
  type Signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBookmark,
  lucideCheck,
  lucideChevronDown,
  lucideLayoutList,
  lucidePencil,
  lucidePlus,
  lucideSave,
  lucideTrash2,
  lucideUsers,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import type {
  ColumnOrderState,
  ColumnPinningState,
  ColumnVisibilityState,
} from '@tanstack/angular-table';
import { finalize, type Observable } from 'rxjs';
import type { UrlWorkingStateBinding } from '../../../composables/presets/use-url-working-state';
import { CurrentAccountService } from '../../../modules/authentication/shared/current-account.service';
import { enginePinningToLayout } from '../lib/column-layout-pinning';
import { describeFilterNode } from '../lib/describe-filter-node';
import { groupChildrenOf } from '../lib/filter-draft';
import { decodeFilterParam } from '../lib/filter-tree-codec';
import { buildViewState, isViewModified } from '../lib/table-view-state';
import type { ColumnLayout } from '../services/data-table-layout-store';
import {
  DataTableViewsStore,
  type SavedTableView,
  type TableViewState,
} from '../services/data-table-views-store';
import type {
  FilterableColumn,
  FilterNode,
  FilterTree,
  LabeledColumn,
  RelationFilterSource,
  TableId,
} from '../types';

/** The slice of `ColumnToggle` the manager reads and drives; `<au-column-toggle>` satisfies it. */
export interface ViewsColumnToggle {
  readonly columns: Signal<readonly LabeledColumn[]>;
  readonly table: Signal<{
    readonly atoms: {
      readonly columnPinning: { get(): ColumnPinningState };
      readonly columnVisibility: { get(): ColumnVisibilityState };
      readonly columnOrder: { get(): ColumnOrderState };
    };
  }>;
  declaredLayout(): ColumnLayout;
  applyLayout(layout: ColumnLayout): readonly string[];
  reset(): void;
}

/** What the save dialog is doing: saving the current state as a new view, or updating one. */
type DialogMode =
  | { readonly kind: 'create' }
  | { readonly kind: 'update'; readonly view: SavedTableView; readonly state: TableViewState };

interface ViewSummary {
  readonly filters: readonly string[];
  /** Label of the sort column; `null` when the view has no sort. */
  readonly sortColumn: string | null;
  readonly sortDescending: boolean;
  readonly columnCount: number;
}

const SHARE_PERMISSION = 'tools.tableView.share';
const SUDO_PERMISSION = 'iam.sudo';

/**
 * Views manager of a route-owning list: a selector of the saved views (filter, sort and column
 * layout) of one `tableId`, with the dialogs to save, update and delete them. It renders nothing
 * when the application binds no views store. Search, page and page size are never part of a view.
 *
 * The state lives in the `workingState` binding (active view, snapshot, applying a view); this
 * component only presents it and drives the column toggle for the column half of a view.
 */
@Component({
  selector: 'au-data-table-views',
  imports: [
    NgIcon,
    ReactiveFormsModule,
    TranslocoDirective,
    HlmAlertDialogImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmDropdownMenuImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSwitchImports,
  ],
  providers: [
    provideIcons({
      lucideBookmark,
      lucideCheck,
      lucideChevronDown,
      lucideLayoutList,
      lucidePencil,
      lucidePlus,
      lucideSave,
      lucideTrash2,
      lucideUsers,
    }),
  ],
  host: { class: 'block shrink-0' },
  template: `
    @if (store.available) {
      <ng-container *transloco="let t">
        <button
          type="button"
          [hlmDropdownMenuTrigger]="menu"
          data-views-trigger
          hlmBtn
          variant="outline"
          size="sm"
          align="start"
        >
          <ng-icon
            [attr.data-views-trigger-icon]="kindIcon()"
            [name]="kindIcon()"
          />
          <!-- Two spans, not sr-only + sm:not-sr-only: not-sr-only resets white-space and
               overflow, so the name wrapped and the button shrank on narrow screens. -->
          <span class="sr-only">{{ activeView()?.name ?? t('TableViews.DefaultView') }}</span>
          <span
            aria-hidden="true"
            class="hidden max-w-48 truncate sm:block"
          >
            {{ activeView()?.name ?? t('TableViews.DefaultView') }}
          </span>
          @if (modified()) {
            <span
              aria-hidden="true"
              class="size-2 rounded-full bg-amber-500"
              data-views-modified
            ></span>
            <span class="sr-only">{{ t('TableViews.Modified') }}</span>
          }
          <ng-icon
            name="lucideChevronDown"
            class="text-muted-foreground"
          />
        </button>

        <ng-template #menu>
          <hlm-dropdown-menu class="w-72">
            @for (group of groups(); track group.key) {
              @if (!$first) {
                <hlm-dropdown-menu-separator />
              }
              <hlm-dropdown-menu-label [attr.data-views-group]="group.key">
                {{ group.key === 'mine' ? t('TableViews.MyViews') : t('TableViews.TeamViews') }}
              </hlm-dropdown-menu-label>
              <hlm-dropdown-menu-group>
                @if (group.key === 'mine') {
                  <button
                    type="button"
                    class="text-left"
                    hlmDropdownMenuItem
                    data-view-id="default"
                    (click)="chooseDefault()"
                  >
                    <ng-icon
                      aria-hidden="true"
                      class="text-muted-foreground shrink-0 text-[length:--spacing(4)]"
                      [attr.data-views-icon]="defaultIcon()"
                      [name]="defaultIcon()"
                    />
                    <span
                      class="flex-1 truncate"
                      data-views-label
                    >
                      {{ t('TableViews.DefaultView') }}
                    </span>
                    @if (activeView() === null) {
                      <span class="sr-only">{{ t('TableViews.Active') }}</span>
                      @if (modified()) {
                        <span
                          hlmBadge
                          variant="outline"
                          data-views-modified-badge
                        >
                          {{ t('TableViews.Modified') }}
                        </span>
                      }
                    }
                  </button>
                }
                @for (view of group.views; track view.id) {
                  <div
                    class="group/row hover:bg-accent focus-within:bg-accent flex items-center rounded-sm"
                  >
                    <button
                      type="button"
                      class="min-w-0 flex-1 text-left hover:bg-transparent focus:bg-transparent"
                      [attr.data-view-id]="view.id"
                      hlmDropdownMenuItem
                      (click)="choose(view)"
                    >
                      <ng-icon
                        aria-hidden="true"
                        class="text-muted-foreground shrink-0 text-[length:--spacing(4)]"
                        [attr.data-views-icon]="iconOf(view, group.key)"
                        [name]="iconOf(view, group.key)"
                      />
                      <span
                        class="flex-1 truncate"
                        data-views-label
                      >
                        {{ view.name }}
                      </span>
                      @if (activeView()?.id === view.id) {
                        <span class="sr-only">{{ t('TableViews.Active') }}</span>
                        @if (modified()) {
                          <span
                            hlmBadge
                            variant="outline"
                            data-views-modified-badge
                          >
                            {{ t('TableViews.Modified') }}
                          </span>
                        }
                      }
                    </button>
                    @if (canEdit(view)) {
                      <div
                        class="ml-auto flex shrink-0"
                        data-view-actions
                      >
                        <button
                          type="button"
                          class="w-auto opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 hover:bg-transparent focus:bg-transparent focus-visible:opacity-100 data-[variant=destructive]:hover:bg-transparent data-[variant=destructive]:focus:bg-transparent"
                          [attr.data-view-edit]="view.id"
                          [attr.aria-label]="t('TableViews.Edit') + ': ' + view.name"
                          hlmDropdownMenuItem
                          (click)="openUpdate(view, view.state)"
                        >
                          <ng-icon name="lucidePencil" />
                        </button>
                        <button
                          type="button"
                          class="w-auto opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 hover:bg-transparent focus:bg-transparent focus-visible:opacity-100 data-[variant=destructive]:hover:bg-transparent data-[variant=destructive]:focus:bg-transparent"
                          [attr.data-view-delete]="view.id"
                          [attr.aria-label]="t('TableViews.Delete') + ': ' + view.name"
                          hlmDropdownMenuItem
                          variant="destructive"
                          (click)="requestDelete(view)"
                        >
                          <ng-icon name="lucideTrash2" />
                        </button>
                      </div>
                    }
                  </div>
                }
              </hlm-dropdown-menu-group>
            }
            <hlm-dropdown-menu-separator />
            <button
              type="button"
              hlmDropdownMenuItem
              data-views-save-new
              (click)="openCreate()"
            >
              <ng-icon name="lucidePlus" />
              {{ t('TableViews.SaveCurrent') }}
            </button>
            @if (canSaveChanges()) {
              <button
                type="button"
                hlmDropdownMenuItem
                data-views-save-changes
                (click)="openSaveChanges()"
              >
                <ng-icon name="lucideSave" />
                {{ t('TableViews.SaveChanges') }}
              </button>
            }
          </hlm-dropdown-menu>
        </ng-template>

        <!-- Save / update dialog -->
        <hlm-dialog
          [state]="dialogOpen() ? 'open' : 'closed'"
          (closed)="dialogOpen.set(false)"
          closeOnOutsidePointerEvents="false"
          autoFocus="[data-views-name]"
        >
          <hlm-dialog-content
            *hlmDialogPortal="let ctx"
            class="max-h-[90vh] w-[min(92vw,32rem)] overflow-y-auto sm:max-w-none"
            [closeLabel]="t('Close')"
            data-views-dialog
          >
            <hlm-dialog-header>
              <h3
                class="text-lg"
                hlmDialogTitle
              >
                {{
                  dialogMode()?.kind === 'update'
                    ? t('TableViews.EditTitle')
                    : t('TableViews.SaveTitle')
                }}
              </h3>
              <p hlmDialogDescription>{{ t('TableViews.SaveDescription') }}</p>
            </hlm-dialog-header>
            <form
              id="table-view-form"
              class="flex flex-col gap-4"
              (submit)="$event.preventDefault(); submit()"
            >
              <hlm-field>
                <label hlmFieldLabel>{{ t('TableViews.Name') }}</label>
                <input
                  aria-required="true"
                  [placeholder]="t('TableViews.NamePlaceholder')"
                  [formControl]="nameControl"
                  data-views-name
                  hlmInput
                />
              </hlm-field>

              @if (showShare()) {
                <div class="flex items-center justify-between gap-4">
                  <div class="flex min-w-0 flex-col gap-1">
                    <label
                      class="text-sm leading-none font-medium"
                      for="table-view-share"
                    >
                      {{ t('TableViews.ShareWithTeam') }}
                    </label>
                    <p
                      id="table-view-share-help"
                      class="text-muted-foreground text-sm"
                      data-views-share-help
                    >
                      {{ t('TableViews.ShareHelp') }}
                    </p>
                  </div>
                  <hlm-switch
                    class="shrink-0"
                    [formControl]="shareControl"
                    data-views-share
                    inputId="table-view-share"
                  />
                </div>
                @if (shareOn() && tenants().length > 1) {
                  <hlm-field>
                    <label hlmFieldLabel>{{ t('TableViews.Tenant') }}</label>
                    <hlm-select
                      [formControl]="tenantControl"
                      data-views-tenant
                    >
                      <hlm-select-trigger class="w-full">
                        <hlm-select-value />
                      </hlm-select-trigger>
                      <hlm-select-content *hlmSelectPortal>
                        <hlm-select-group>
                          @for (tenant of tenants(); track tenant.id) {
                            <hlm-select-item [value]="tenant.id">{{ tenant.name }}</hlm-select-item>
                          }
                        </hlm-select-group>
                      </hlm-select-content>
                    </hlm-select>
                  </hlm-field>
                }
              }

              <section
                class="bg-muted flex flex-col gap-2 rounded-lg p-4"
                data-views-summary
              >
                <h4 class="text-muted-foreground text-xs">{{ t('TableViews.Content') }}</h4>
                <p
                  class="text-sm"
                  data-views-summary-line
                >
                  {{ summaryLine(t) }}
                </p>
              </section>
            </form>
            <hlm-dialog-footer>
              <button
                type="button"
                hlmBtn
                variant="outline"
                (click)="ctx.close()"
              >
                {{ t('Cancel') }}
              </button>
              <button
                type="submit"
                [disabled]="saving() || nameBlank()"
                form="table-view-form"
                data-views-submit
                hlmBtn
              >
                {{ t('Save') }}
              </button>
            </hlm-dialog-footer>
          </hlm-dialog-content>
        </hlm-dialog>

        <!-- Delete confirmation -->
        <hlm-alert-dialog>
          <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
            <hlm-alert-dialog-header>
              <h2 hlmAlertDialogTitle>{{ t('TableViews.Delete') }}</h2>
              <p hlmAlertDialogDescription>
                {{ t('TableViews.DeleteConfirm', { name: viewToDelete()?.name }) }}
                @if (viewToDelete()?.isShared) {
                  <span data-views-delete-shared-warning>
                    {{ t('TableViews.DeleteSharedWarning') }}
                  </span>
                }
              </p>
            </hlm-alert-dialog-header>
            <hlm-alert-dialog-footer>
              <button
                hlmAlertDialogCancel
                (click)="ctx.close()"
              >
                {{ t('Cancel') }}
              </button>
              <button
                hlmAlertDialogAction
                data-views-delete-confirm
                (click)="confirmDelete(); ctx.close()"
              >
                {{ t('TableViews.Delete') }}
              </button>
            </hlm-alert-dialog-footer>
          </hlm-alert-dialog-content>
        </hlm-alert-dialog>
      </ng-container>
    }
  `,
})
export class DataTableViews {
  protected readonly store = inject(DataTableViewsStore);
  private readonly account = inject(CurrentAccountService);
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly tableId = input.required<TableId>();
  readonly workingState = input.required<UrlWorkingStateBinding>();
  readonly columnToggle = input.required<ViewsColumnToggle>();
  /** The columns the filter control receives: they name the leaves of a filter in the summary. */
  readonly columns = input.required<readonly FilterableColumn[]>();
  readonly relationSources = input<Readonly<Record<string, RelationFilterSource>>>({});

  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // dialogs
  protected readonly dialogOpen = signal(false);
  protected readonly dialogMode = signal<DialogMode | null>(null);
  protected readonly viewToDelete = signal<SavedTableView | null>(null);
  protected readonly saving = signal(false);
  protected readonly nameControl = new FormControl('', { nonNullable: true });
  protected readonly shareControl = new FormControl(false, { nonNullable: true });
  protected readonly tenantControl = new FormControl<string | null>(null);
  protected readonly shareOn = toSignal(this.shareControl.valueChanges, { initialValue: false });
  private readonly nameValue = toSignal(this.nameControl.valueChanges, { initialValue: '' });
  protected readonly nameBlank = computed(() => this.nameValue().trim() === '');

  // derived state
  protected readonly tenants = this.account.tenants;
  private readonly views = computed(() => this.workingState().views()?.views ?? []);
  /** «Mis vistas» always shows (it holds «Vista predeterminada»); «Del equipo» only with shared views. */
  protected readonly groups = computed(() => {
    const views = this.views();
    const team = views.filter((view) => view.isShared);
    return [
      { key: 'mine', views: views.filter((view) => !view.isShared) },
      ...(team.length > 0 ? [{ key: 'team', views: team }] : []),
    ];
  });

  /** The active stored view; `null` is «Vista predeterminada» (also while the id is unresolved). */
  protected readonly activeView = computed(() => {
    const id = this.workingState().activeViewId();
    return this.views().find((view) => view.id === id) ?? null;
  });

  /**
   * Flips after the first render: the toggle captures its declared layout in its own first
   * effect, which may run after this component's first read of it.
   */
  private readonly rendered = signal(false);

  private readonly layout = computed<ColumnLayout>(() => {
    const { atoms } = this.columnToggle().table();
    return this.normalize({
      columnPinning: enginePinningToLayout(atoms.columnPinning.get()),
      columnVisibility: atoms.columnVisibility.get(),
      columnOrder: atoms.columnOrder.get(),
    });
  });

  protected readonly modified = computed(() => {
    const reference = this.activeView()?.state ?? {
      columns: this.declared(),
    };
    return isViewModified(
      this.workingState().params(),
      this.layout(),
      reference.columns === undefined
        ? reference
        : { ...reference, columns: this.normalize(reference.columns) },
    );
  });

  protected readonly canSaveChanges = computed(() => {
    const view = this.activeView();
    return view !== null && this.canEdit(view) && this.modified();
  });

  private readonly canShare = computed(
    () => this.account.hasPermission(SHARE_PERMISSION) && this.tenants().length > 0,
  );

  /** The share fields belong to the owner: a sudo editing a colleague's view never sees them. */
  protected readonly showShare = computed(() => {
    const mode = this.dialogMode();
    if (mode === null || !this.canShare()) return false;
    return mode.kind === 'create' || this.isOwner(mode.view);
  });

  protected readonly summary = computed<ViewSummary>(() => {
    const mode = this.dialogMode();
    if (mode === null)
      return { filters: [], sortColumn: null, sortDescending: false, columnCount: 0 };
    return this.summarize(
      mode.kind === 'create'
        ? buildViewState(this.workingState().params(), this.layout())
        : mode.state,
    );
  });

  constructor() {
    afterNextRender(() => this.rendered.set(true));

    // A new session starts from the server's active view: the working state applied its filter and
    // sort, and its columns are applied here, the owner of the column toggle, as a choice would.
    effect(() => {
      const columns = this.workingState().entryView()?.state.columns;
      if (columns !== undefined) untracked(() => this.applyColumns(columns));
    });
  }

  /** `filter · N visible columns · sorted by X`, each part in the account's language. */
  protected summaryLine(t: (key: string, params?: Record<string, unknown>) => string): string {
    const summary = this.summary();
    return [
      summary.filters.length > 0 ? summary.filters.join(', ') : t('TableViews.NoFilters'),
      summary.columnCount === 1
        ? t('TableViews.VisibleColumn')
        : t('TableViews.VisibleColumns', { count: summary.columnCount }),
      summary.sortColumn === null
        ? t('TableViews.NoSort')
        : t(summary.sortDescending ? 'TableViews.SortByDescending' : 'TableViews.SortBy', {
            column: summary.sortColumn,
          }),
    ].join(' · ');
  }

  /** The kind of the active view: default, team or personal. */
  protected kindIcon(): string {
    const view = this.activeView();
    if (view === null) return 'lucideLayoutList';
    return view.isShared ? 'lucideUsers' : 'lucideBookmark';
  }

  protected defaultIcon(): string {
    return this.activeView() === null ? 'lucideCheck' : 'lucideLayoutList';
  }

  /** Leading icon of a row: a check when active, else the kind of view (team or personal). */
  protected iconOf(view: SavedTableView, group: string): string {
    if (this.activeView()?.id === view.id) return 'lucideCheck';
    return group === 'team' ? 'lucideUsers' : 'lucideBookmark';
  }

  protected canEdit(view: SavedTableView): boolean {
    return this.isOwner(view) || (view.isShared && this.account.hasPermission(SUDO_PERMISSION));
  }

  protected choose(view: SavedTableView): void {
    this.workingState().applyView(view);
    const columns = view.state.columns;
    if (columns !== undefined) this.applyColumns(columns);
  }

  private applyColumns(columns: ColumnLayout): void {
    if (this.columnToggle().applyLayout(columns).length > 0) {
      toast.warning(this.transloco.translate('TableViews.UnknownColumnsDropped'));
    }
  }

  protected chooseDefault(): void {
    this.workingState().applyView(null);
    this.columnToggle().reset();
  }

  protected openCreate(): void {
    this.nameControl.reset('');
    this.shareControl.reset(false);
    this.tenantControl.reset(this.tenants()[0]?.id ?? null);
    this.dialogMode.set({ kind: 'create' });
    this.dialogOpen.set(true);
  }

  protected openSaveChanges(): void {
    const view = this.activeView();
    if (view === null) return;
    this.openUpdate(view, buildViewState(this.workingState().params(), this.layout()));
  }

  protected openUpdate(view: SavedTableView, state: TableViewState): void {
    this.nameControl.reset(view.name);
    this.shareControl.reset(view.isShared);
    this.tenantControl.reset(view.tenantId ?? this.tenants()[0]?.id ?? null);
    this.dialogMode.set({ kind: 'update', view, state });
    this.dialogOpen.set(true);
  }

  protected submit(): void {
    const mode = this.dialogMode();
    const name = this.nameControl.value.trim();
    if (mode === null) return;
    if (name === '') return;

    const shared = this.showShare() && this.shareControl.value;
    const tenantId = shared
      ? this.tenants().length > 1
        ? this.tenantControl.value
        : (this.tenants()[0]?.id ?? null)
      : null;

    this.saving.set(true);
    if (mode.kind === 'create') {
      const state = buildViewState(this.workingState().params(), this.layout());
      this.finish(
        this.store.create(this.tableId(), { name, isShared: shared, tenantId, state }),
        (created) => {
          this.workingState().reloadViews();
          this.workingState().markActive(created.id);
        },
      );
      return;
    }

    this.finish(
      this.store.update({
        id: mode.view.id,
        name,
        ...(this.showShare() ? { isShared: shared, tenantId } : {}),
        state: mode.state,
      }),
      () => this.workingState().reloadViews(),
    );
  }

  protected requestDelete(view: SavedTableView): void {
    this.viewToDelete.set(view);
    this.deleteDialog()?.open();
  }

  protected confirmDelete(): void {
    const view = this.viewToDelete();
    if (view === null) return;
    const wasActive = this.workingState().activeViewId() === view.id;
    this.store.delete(view.id).subscribe(() => {
      // Before the reload: a snapshot without the active id must not read as an unavailable view.
      if (wasActive) this.workingState().markActive(null);
      this.workingState().reloadViews();
    });
  }

  // ─── private ────────────────────────────────────────────────

  /** A failed save is not caught: it surfaces through the app's GraphQL error handling. */
  private finish<R>(request: Observable<R>, onSaved: (result: R) => void): void {
    request.pipe(finalize(() => this.saving.set(false))).subscribe((result) => {
      onSaved(result);
      toast.success(this.transloco.translate('TableViews.Saved'));
      this.dialogOpen.set(false);
    });
  }

  private isOwner(view: SavedTableView): boolean {
    const accountId = this.account.accountId();
    return accountId !== null && view.ownerAccountId === accountId;
  }

  private declared(): ColumnLayout {
    // Tracked so it is read again once the toggle has captured its declared layout.
    this.rendered();
    return this.columnToggle().declaredLayout();
  }

  /** The toggle's `[]` order means its natural order, which `declaredLayout` spells out. */
  private normalize(layout: ColumnLayout): ColumnLayout {
    return layout.columnOrder.length > 0
      ? layout
      : { ...layout, columnOrder: this.declared().columnOrder };
  }

  private summarize(state: TableViewState): ViewSummary {
    const columnLabels = new Map(
      this.columnToggle()
        .columns()
        .map((c) => [c.key, c.label]),
    );
    const filterLabels = new Map(this.columns().map((c) => [c.key, c.label]));

    const decoded = state.filter === undefined ? null : decodeFilterParam(state.filter);
    const filters =
      decoded?.ok === true
        ? groupChildrenOf(decoded.json as FilterTree).map((node: FilterNode) =>
            describeFilterNode(node, {
              columns: this.columns(),
              relationSources: this.relationSources(),
              translator: this.transloco,
            }),
          )
        : [];

    let sortColumn: string | null = null;
    const sortDescending = state.sort?.startsWith('-') === true;
    if (state.sort !== undefined) {
      const id = sortDescending ? state.sort.slice(1) : state.sort;
      sortColumn = columnLabels.get(id) ?? filterLabels.get(id) ?? id;
    }

    return {
      filters,
      sortColumn,
      sortDescending,
      columnCount: this.visibleColumns(state.columns).length,
    };
  }

  /** Visible column ids in display order; declared visibility holds for the ones a layout omits. */
  private visibleColumns(layout: ColumnLayout | undefined): string[] {
    if (layout === undefined) return [];
    const ids = this.columnToggle()
      .columns()
      .map((column) => column.key);
    const visibility = { ...this.declared().columnVisibility, ...layout.columnVisibility };
    const order = layout.columnOrder.length > 0 ? layout.columnOrder : ids;
    return [...order, ...ids.filter((id) => !order.includes(id))].filter(
      (id) => ids.includes(id) && visibility[id] !== false,
    );
  }
}
