/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 *
 * #region customizations
 * Extended (not regenerated) with the upload dialog + validate/reject/recover
 * row actions. See `supplier-document-upload-dialog.component.ts`,
 * `supplier-document-reject-dialog.component.ts`, and
 * `supplier-document-list-actions-cell.component.ts` for the pieces wired
 * here.
 * The inbox shows five columns only (`getSupplierDocumentListColumns`), has no create button
 * (documents are born by upload or reception channel, BR-BPP-SUPPLIER-DOCUMENT-009) and opens a
 * read-only detail dialog from the row's "View" action.
 * #endregion
 */
import {
  Component,
  computed,
  inject,
  Injector,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  buildWorkingStateMetadata,
  ColumnToggle,
  CurrentAccountService,
  DataTable,
  DataTableViews,
  DEFAULT_PAGE_SIZE,
  getExportableColumns,
  getFilterableColumns,
  getRelationsNode,
  getSearchableColumnIds,
  getToggleableColumns,
  HeadSelection,
  listContainerClass,
  ProgressUploader,
  RowSelection,
  TableExport,
  TableFilters,
  TablePagination,
  TableSearch,
  useBreadcrumbs,
  useGraphqlList,
  usePaginatedDataTable,
  useRelationFilterSource,
  useUrlWorkingState,
  type DataTableColumnDef,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCloudUpload } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity/data-access';
import { getLegalEntityStandaloneColumns } from '../../legal-entity/legal-entity.columns';
import {
  mutateRecoverSupplierDocument,
  mutateRejectSupplierDocument,
  mutateValidateSupplierDocument,
} from '../data-access/supplier-document-actions.fetcher';
import { SUPPLIER_DOCUMENT_LIST_CONFIG } from '../data-access/supplier-document.list-config';
import { getSupplierDocumentStandaloneColumns } from '../supplier-document.columns';
import { SupplierDocumentDetailDialogComponent } from './supplier-document-detail-dialog.component';
import { SupplierDocumentListActionsCell } from './supplier-document-list-actions-cell.component';
import { getSupplierDocumentListColumns } from './supplier-document-list.columns';
import { SupplierDocumentRejectDialogComponent } from './supplier-document-reject-dialog.component';
import {
  SupplierDocumentUploadDialogComponent,
  type SupplierDocumentUploadResult,
} from './supplier-document-upload-dialog.component';

type PendingConfirmAction = {
  doc: BusinessPartnerPortalSupplierDocument;
  mode: 'validate' | 'recover' | 'delete';
};

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    DataTableViews,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmButtonImports,
    HlmAlertDialogImports,
    ProgressUploader,
    SupplierDocumentUploadDialogComponent,
    SupplierDocumentRejectDialogComponent,
    SupplierDocumentDetailDialogComponent,
  ],
  providers: [
    provideIcons({ lucideCloudUpload }),
    provideTranslocoScope('business-partner-portal'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'business-partner-portal'"
      [class]="containerClass"
    >
      <div
        class="mb-2 flex items-center justify-between"
        data-tour="business-partner-portal.supplier-document.header"
      >
        <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ng-icon
            name="lucideCloudUpload"
            class="text-[1em]"
          />
          {{ t('business-partner-portal.supplier-document.Title') }}
        </h1>
      </div>

      <!-- Toolbar -->
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-2">
          <au-table-search
            [placeholder]="t('FilterPlaceholder')"
            [value]="paginated.search.value()"
            (search)="paginated.setSearch($event)"
          />
          <au-data-table-views
            [tableId]="tableId"
            [workingState]="urlState"
            [columnToggle]="columnToggle"
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
          />
        </div>
        <div class="flex items-center gap-2">
          @if (canUpload()) {
            <button
              hlmBtn
              variant="outline"
              size="sm"
              (click)="openUploadDialog()"
            >
              <ng-icon
                name="lucideCloudUpload"
                class="sm:mr-1"
              />
              <span class="hidden sm:inline">
                {{ t('business-partner-portal.supplier-document.Upload') }}
              </span>
            </button>
          }
          <au-table-filters
            [columns]="filterableColumns()"
            [relationSources]="relationFilterSources"
            [value]="paginated.filters.value()"
            data-tour="business-partner-portal.supplier-document.filter"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
            #columnToggle
            [tableId]="tableId"
            [table]="paginated.table"
            [columns]="toggleableColumns()"
          />
          <au-table-export
            [table]="paginated.table"
            [columns]="exportableColumns()"
            filename="supplier-documents"
          />
        </div>
      </div>

      <!-- Table -->
      <au-data-table
        [table]="paginated.table"
        [loading]="paginated.loading() || urlState.pending()"
        [emptyMessage]="t('business-partner-portal.supplier-document.NoSupplierDocumentsFound')"
        data-tour="business-partner-portal.supplier-document.table"
      />

      <!-- Pagination -->
      <au-table-pagination [table]="paginated.table" />

      <!-- Upload dialog -->
      <au-supplier-document-upload-dialog
        [open]="uploadDialogOpen()"
        [legalEntityOptions]="legalEntityOptions()"
        (uploadStarted)="uploadDialogOpen.set(false)"
        (uploaded)="onUploaded($event)"
        (cancel)="uploadDialogOpen.set(false)"
      />

      <!-- Detail dialog (read-only) -->
      <au-supplier-document-detail-dialog
        [open]="detailDialogOpen()"
        [document]="detailTarget()"
        (cancel)="detailDialogOpen.set(false)"
      />

      <!-- Reject dialog -->
      <au-supplier-document-reject-dialog
        [open]="rejectDialogOpen()"
        [documentNumber]="rejectTarget()?.documentNumber ?? null"
        [saving]="rejectSaving()"
        (confirm)="onConfirmReject($event)"
        (cancel)="rejectDialogOpen.set(false)"
      />

      <!-- Validate / Recover / Delete confirmation (single shared dialog, mode-switched) -->
      <hlm-alert-dialog
        [state]="confirmOpen() ? 'open' : 'closed'"
        (closed)="confirmOpen.set(false)"
      >
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              @switch (pendingAction()?.mode) {
                @case ('validate') {
                  {{ t('business-partner-portal.supplier-document.ValidateSupplierDocument') }}
                }
                @case ('delete') {
                  {{ t('Delete') }}
                  {{ t('business-partner-portal.supplier-document.SupplierDocument') }}
                }
                @default {
                  {{ t('business-partner-portal.supplier-document.RecoverSupplierDocument') }}
                }
              }
            </h2>
            <p hlmAlertDialogDescription>
              @switch (pendingAction()?.mode) {
                @case ('validate') {
                  {{
                    t(
                      'business-partner-portal.supplier-document.ValidateSupplierDocumentConfirmation',
                      { documentNumber: pendingAction()?.doc?.documentNumber ?? '' }
                    )
                  }}
                }
                @case ('delete') {
                  {{
                    t('DeleteConfirmation', {
                      name: pendingAction()?.doc?.documentNumber ?? pendingAction()?.doc?.id ?? '',
                    })
                  }}
                }
                @default {
                  {{
                    t(
                      'business-partner-portal.supplier-document.RecoverSupplierDocumentConfirmation',
                      { documentNumber: pendingAction()?.doc?.documentNumber ?? '' }
                    )
                  }}
                }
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
              (click)="onConfirmAction(); ctx.close()"
            >
              @switch (pendingAction()?.mode) {
                @case ('validate') {
                  {{ t('business-partner-portal.supplier-document.Validate') }}
                }
                @case ('delete') {
                  {{ t('Delete') }}
                }
                @default {
                  {{ t('business-partner-portal.supplier-document.Recover') }}
                }
              }
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>

      <au-progress-uploader [title]="t('business-partner-portal.supplier-document.Uploading')" />
    </div>
  `,
})
export default class SupplierDocumentListComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);
  private readonly account = inject(CurrentAccountService);
  private readonly injector = inject(Injector);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  protected readonly tableId = 'businessPartnerPortal.supplierDocument.list';
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalSupplierDocument> | undefined;
        workingState: ResolvedWorkingState;
        legalEntityOptions: BusinessPartnerPortalLegalEntity[];
      }
    | undefined;

  // columns
  private readonly baseColumns = getSupplierDocumentStandaloneColumns({
    translator: this.transloco,
  });
  // Toolbar helpers read the five inbox columns, not the ~30 generated ones: a filter or toggle for
  // a column the table does not have would do nothing.
  private readonly listColumns = getSupplierDocumentListColumns(this.baseColumns);
  protected readonly filterableColumns = () => getFilterableColumns(this.listColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.listColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.listColumns);
  private readonly searchColumns = getSearchableColumnIds(this.listColumns);
  private readonly relations = getRelationsNode(this.listColumns);
  protected readonly columns: DataTableColumnDef<BusinessPartnerPortalSupplierDocument>[] = [
    {
      id: 'actions',
      sticky: 'left',
      size: 50,
      enableHiding: false,
      enableSorting: false,
      header: '',
      cell: () =>
        flexRenderComponent(SupplierDocumentListActionsCell, {
          inputs: {
            onRequestView: (supplierDocument: BusinessPartnerPortalSupplierDocument) =>
              this.onView(supplierDocument),
            onRequestValidate: (supplierDocument: BusinessPartnerPortalSupplierDocument) =>
              this.onRequestValidate(supplierDocument),
            onRequestReject: (supplierDocument: BusinessPartnerPortalSupplierDocument) =>
              this.onRequestReject(supplierDocument),
            onRequestRecover: (supplierDocument: BusinessPartnerPortalSupplierDocument) =>
              this.onRequestRecover(supplierDocument),
            onRequestDelete: (supplierDocument: BusinessPartnerPortalSupplierDocument) =>
              this.onRequestDelete(supplierDocument),
          },
        }),
    },
    {
      id: 'select',
      sticky: 'left',
      size: 40,
      enableHiding: false,
      enableSorting: false,
      header: () => flexRenderComponent(HeadSelection),
      cell: () => flexRenderComponent(RowSelection),
    },
    ...this.listColumns,
  ];

  // relation filter sources
  protected readonly legalEntityFilterSource =
    useRelationFilterSource<BusinessPartnerPortalLegalEntity>({
      listConfig: LEGAL_ENTITY_LIST_CONFIG,
      searchColumns: getSearchableColumnIds(
        getLegalEntityStandaloneColumns({ translator: this.transloco }),
      ),
      displayFieldTemplate: '{name}',
    });
  protected readonly relationFilterSources = {
    'legalEntity.name': this.legalEntityFilterSource,
  };

  // composables
  private readonly breadcrumb = useBreadcrumbs([{ translation: 'navigation.SupplierDocuments' }]);
  private readonly list = useGraphqlList<BusinessPartnerPortalSupplierDocument>(
    SUPPLIER_DOCUMENT_LIST_CONFIG,
  );
  protected readonly paginated = usePaginatedDataTable<BusinessPartnerPortalSupplierDocument>({
    paginate: (input) => this.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    initialState: this.dataResolved?.workingState.state,
    relations: () => this.relations,
  });

  protected readonly urlState = useUrlWorkingState({
    tableId: this.tableId,
    paginated: this.paginated,
    metadata: buildWorkingStateMetadata(this.baseColumns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
    relationSources: this.relationFilterSources,
    resolved: this.dataResolved?.workingState,
    enabled: () => true,
  });

  // permission gates
  protected readonly canUpload = computed(() =>
    this.account.hasPermission('businessPartnerPortal.supplierDocument.create'),
  );

  // legal-entity options for the upload dialog's picker
  protected readonly legalEntityOptions = signal<BusinessPartnerPortalLegalEntity[]>(
    this.dataResolved?.legalEntityOptions ?? [],
  );

  // detail dialog state
  protected readonly detailDialogOpen = signal(false);
  protected readonly detailTarget = signal<BusinessPartnerPortalSupplierDocument | null>(null);

  // upload dialog state
  protected readonly uploadDialogOpen = signal(false);

  // reject dialog state
  protected readonly rejectDialogOpen = signal(false);
  protected readonly rejectTarget = signal<BusinessPartnerPortalSupplierDocument | null>(null);
  protected readonly rejectSaving = signal(false);

  // validate / recover confirmation state
  protected readonly confirmOpen = signal(false);
  protected readonly pendingAction = signal<PendingConfirmAction | null>(null);

  constructor() {
    if (this.dataResolved?.pagination) {
      this.paginated.seed(this.dataResolved.pagination);
    }
  }

  // ─── methods ────────────────────────────────────────────────

  onView(supplierDocument: BusinessPartnerPortalSupplierDocument) {
    this.detailTarget.set(supplierDocument);
    this.detailDialogOpen.set(true);
  }

  protected openUploadDialog(): void {
    this.uploadDialogOpen.set(true);
  }

  // Runs when the batch settles (the dialog closed when it started); per-file status is in the panel.
  protected onUploaded(result: SupplierDocumentUploadResult): void {
    if (result.failureCount > 0) {
      toast.warning(
        this.transloco.translate('business-partner-portal.supplier-document.UploadPartialSuccess', {
          successCount: result.successCount,
          totalCount: result.successCount + result.failureCount,
        }),
      );
    } else {
      toast.success(
        this.transloco.translate('business-partner-portal.supplier-document.UploadSuccess'),
      );
    }
    void this.paginated.refetch();
  }

  protected onRequestValidate(doc: BusinessPartnerPortalSupplierDocument): void {
    this.pendingAction.set({ doc, mode: 'validate' });
    this.confirmOpen.set(true);
  }

  protected onRequestRecover(doc: BusinessPartnerPortalSupplierDocument): void {
    this.pendingAction.set({ doc, mode: 'recover' });
    this.confirmOpen.set(true);
  }

  /** @rule BR-BPP-SUPPLIER-DOCUMENT-019 */
  protected onRequestDelete(doc: BusinessPartnerPortalSupplierDocument): void {
    this.pendingAction.set({ doc, mode: 'delete' });
    this.confirmOpen.set(true);
  }

  /**
   * Runs the confirmed validate / recover / delete; the delete branch owns the rule.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-019
   */
  protected async onConfirmAction(): Promise<void> {
    const action = this.pendingAction();
    if (!action) return;

    try {
      // `mutateValidateSupplierDocument`/`mutateRecoverSupplierDocument` call
      // `inject(Apollo)` internally; re-enter the component's injection
      // context since this handler runs from a click event, not the
      // constructor (mirrors report-catalog's `toggleReportFavorite` call).
      if (action.mode === 'validate') {
        await lastValueFrom(
          runInInjectionContext(this.injector, () => mutateValidateSupplierDocument(action.doc.id)),
        );
        toast.success(
          this.transloco.translate('business-partner-portal.supplier-document.ValidateSuccess'),
        );
      } else if (action.mode === 'delete') {
        await lastValueFrom(this.list.deleteById!(action.doc.id));
        toast.success(
          `${this.transloco.translate('Deleted.M')} ${this.transloco.translate('Successfully')}`,
        );
      } else {
        await lastValueFrom(
          runInInjectionContext(this.injector, () => mutateRecoverSupplierDocument(action.doc.id)),
        );
        toast.success(
          this.transloco.translate('business-partner-portal.supplier-document.RecoverSuccess'),
        );
      }
      void this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.pendingAction.set(null);
      this.confirmOpen.set(false);
    }
  }

  protected onRequestReject(doc: BusinessPartnerPortalSupplierDocument): void {
    this.rejectTarget.set(doc);
    this.rejectDialogOpen.set(true);
  }

  protected async onConfirmReject(rejectionNotes: string): Promise<void> {
    const doc = this.rejectTarget();
    if (!doc) return;

    this.rejectSaving.set(true);
    try {
      await lastValueFrom(
        runInInjectionContext(this.injector, () =>
          mutateRejectSupplierDocument(doc.id, rejectionNotes),
        ),
      );
      toast.success(
        this.transloco.translate('business-partner-portal.supplier-document.RejectSuccess'),
      );
      this.rejectDialogOpen.set(false);
      void this.paginated.refetch();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.rejectSaving.set(false);
    }
  }
}
