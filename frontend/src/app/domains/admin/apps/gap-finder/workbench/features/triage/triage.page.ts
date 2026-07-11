/**
 * V1 «Bandeja de triaje» (add-gap-finder-triage-view, design D6/D7) — the analyst's first screen:
 * "does this idea deserve my time?". Calques the `report-selector` list shape (`WorkbenchPageHeader`
 * + `listContainerClass('standalone')` + `usePaginatedDataTable`, NO `WorkbenchPageShell` —
 * list-screen convention), over the DERIVED `TriageRow` (idea + company + latest-study pre-screen,
 * assembled by `paginateTriageRows`, design D3 — batched generated queries, never a per-idea FMP
 * fetch).
 *
 * Row actions (design D4/D5, both over the GENERATED `gapFinderUpdateInvestmentIdeaById` — no new
 * endpoint, no new permission):
 *  - «Estudiar»: flips `isStudied = true` (the idea leaves the inbox — triaged), THEN navigates to
 *    V2 launch with `?ticker=<T>&origin=IDEA`.
 *  - «Descartar…»: opens `TriageDiscardDialog`; on confirm writes the three discard fields with
 *    `discardedAt = now`. Discarded rows stay listed, de-emphasized (chip + opacity, cells own it).
 *  - «Restaurar» (discarded rows): clears the three discard fields back to `null`.
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  DataTable,
  DEFAULT_PAGE_SIZE,
  getFilterableColumns,
  getSearchableColumnIds,
  listContainerClass,
  TableFilters,
  TablePagination,
  TableSearch,
  useBreadcrumbs,
  useGraphqlUpdate,
  usePaginatedDataTable,
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInbox, lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { updateByIdMutation } from '../../../investment-idea';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import { TriageActionsCell } from './triage-actions-cell.component';
import {
  TriageDiscardDialog,
  type TriageDiscardPayload,
} from './triage-discard-dialog.component';
import { getTriageColumns } from './triage.columns';
import { deriveTriageCounter, type TriageRow } from './triage.derive';
import { paginateTriageRows, TRIAGE_BASE_WHERE } from './triage.graphql';

@Component({
  selector: 'au-triage-page',
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    WorkbenchPageHeader,
    DataTable,
    TableFilters,
    TablePagination,
    TableSearch,
    TriageDiscardDialog,
  ],
  providers: [provideIcons({ lucideInbox, lucideRefreshCw }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.triage.Title')"
        [subtitle]="t('gap-finder.triage.Subtitle')"
        icon="lucideInbox"
      >
        <div
          actions
          class="flex items-center gap-3"
        >
          <span class="text-muted-foreground text-sm">
            {{
              t('gap-finder.triage.Pending', {
                pending: counter().pending,
                minutes: counter().minutes,
              })
            }}
          </span>
          <button
            hlmBtn
            variant="outline"
            size="sm"
            type="button"
            (click)="onRefresh()"
          >
            <ng-icon name="lucideRefreshCw" />
            <span class="sr-only">{{ t('gap-finder.triage.Refresh') }}</span>
          </button>
        </div>
      </au-workbench-page-header>

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
        />
        <au-table-filters
          [columns]="filterableColumns()"
          (filtersChange)="paginated.setFilters($event)"
        />
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading()"
        [emptyMessage]="t('gap-finder.triage.NoIdeasFound')"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Omission-cost note (design D6: NO link — V6 does not exist yet) -->
      <p class="text-muted-foreground text-xs">
        {{ t('gap-finder.triage.OmissionCostNote') }}
      </p>

      <!-- Discard dialog (design D4) -->
      <au-triage-discard-dialog
        [open]="discardDialogOpen()"
        [ticker]="rowToDiscard()?.idea?.ticker ?? ''"
        (confirm)="onConfirmDiscard($event)"
        (cancel)="onCancelDiscard()"
      />
    </div>
  `,
})
export default class TriagePage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.Triage' },
  ]);

  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | DataTableData<TriageRow>
    | undefined;

  // dialog state
  readonly discardDialogOpen = signal(false);
  readonly rowToDiscard = signal<TriageRow | null>(null);

  // columns
  private readonly baseColumns = getTriageColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  protected readonly columns: DataTableColumnDef<TriageRow>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(TriageActionsCell, {
          inputs: {
            onRequestStudy: (row: TriageRow) => void this.onStudy(row),
            onRequestDiscard: (row: TriageRow) => this.onRequestDiscard(row),
            onRequestRestore: (row: TriageRow) => void this.onRestore(row),
          },
        }),
    },
    ...this.baseColumns,
  ];

  // composables
  private readonly update = useGraphqlUpdate(updateByIdMutation);
  protected readonly paginated = usePaginatedDataTable<TriageRow>({
    paginate: (input) => paginateTriageRows(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    // The inbox's base filter — ANDed with the user's search/filters so a search can never
    // surface a studied or soft-deleted idea (design D6).
    constraint: () => TRIAGE_BASE_WHERE,
    getRowId: (row) => row.idea.id,
  });

  /**
   * «N pendientes · triaje estimado ~X min» (design D6). Counted over the LOADED rows (the design
   * blesses "un computed sobre las filas"): the pagination `total` includes discarded rows (they
   * stay listed, de-emphasized), so it cannot be used as-is; for this personal tool's volume the
   * inbox fits one page, where the row count IS the pending count.
   */
  protected readonly counter = computed(() => {
    const pendingInPage = this.paginated
      .data()
      .rows.filter((row) => row.idea.discardedAt == null).length;
    return deriveTriageCounter(pendingInPage);
  });

  constructor() {
    if (this.dataResolved) {
      this.paginated.seed(this.dataResolved);
    }
  }

  // ─── actions ────────────────────────────────────────────────

  onRefresh(): void {
    void this.paginated.refetch();
  }

  /** «Estudiar» (design D5): flip `isStudied` FIRST (the idea is triaged and leaves the inbox),
   * then cross-link to V2 launch with the ticker prefilled and `origin=IDEA`. */
  async onStudy(row: TriageRow): Promise<void> {
    try {
      await lastValueFrom(this.update.update({ id: row.idea.id, isStudied: true }));
      await this.router.navigate(['/gap-finder/workbench/launch'], {
        queryParams: { ticker: row.idea.ticker, origin: 'IDEA' },
      });
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onRequestDiscard(row: TriageRow): void {
    this.rowToDiscard.set(row);
    this.discardDialogOpen.set(true);
  }

  async onConfirmDiscard(payload: TriageDiscardPayload): Promise<void> {
    const row = this.rowToDiscard();
    if (!row) return;

    try {
      await lastValueFrom(
        this.update.update({
          id: row.idea.id,
          discardCategory: payload.category,
          discardComment: payload.comment,
          discardedAt: new Date().toISOString(),
        }),
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.discardDialogOpen.set(false);
      this.rowToDiscard.set(null);
    }
  }

  onCancelDiscard(): void {
    this.discardDialogOpen.set(false);
    this.rowToDiscard.set(null);
  }

  /** «Restaurar» (design D4): the three discard fields back to `null`. */
  async onRestore(row: TriageRow): Promise<void> {
    try {
      await lastValueFrom(
        this.update.update({
          id: row.idea.id,
          discardCategory: null,
          discardComment: null,
          discardedAt: null,
        }),
      );
      await this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }
}
