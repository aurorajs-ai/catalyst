/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.module.yaml
 *
 * #region customizations
 * Extended (not regenerated) with the upload dialog + validate/reject/recover
 * row actions. See `supplier-document-upload-dialog.component.ts`,
 * `supplier-document-reject-dialog.component.ts`, and
 * `supplier-document-list-actions-cell.component.ts` for the pieces wired
 * here.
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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ColumnToggle,
  CurrentAccountService,
  DataTable,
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
  type DataTableColumnDef,
  type DataTableData,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCloudUpload, lucidePlus } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
import { lastValueFrom } from 'rxjs';
import {
  mutateRecoverSupplierDocument,
  mutateRejectSupplierDocument,
  mutateValidateSupplierDocument,
} from '../data-access/supplier-document-actions.fetcher';
import { SUPPLIER_DOCUMENT_LIST_CONFIG } from '../data-access/supplier-document.list-config';
import { getSupplierDocumentStandaloneColumns } from '../supplier-document.columns';
import { SupplierDocumentListActionsCell } from './supplier-document-list-actions-cell.component';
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
    RouterLink,
    TranslocoDirective,
    NgIcon,
    ColumnToggle,
    DataTable,
    TableExport,
    TableFilters,
    TablePagination,
    TableSearch,
    HlmButtonImports,
    HlmAlertDialogImports,
    ProgressUploader,
    SupplierDocumentUploadDialogComponent,
    SupplierDocumentRejectDialogComponent,
  ],
  providers: [
    provideIcons({ lucidePlus, lucideCloudUpload }),
    provideTranslocoScope('business-partner-portal'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'business-partner-portal'"
      [class]="containerClass"
    >
      <div class="mb-2 flex items-center justify-between">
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
        <au-table-search
          [placeholder]="t('FilterPlaceholder')"
          [value]="paginated.search.value()"
          (search)="paginated.setSearch($event)"
        />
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
          <a
            hlmBtn
            size="sm"
            routerLink="new"
          >
            <ng-icon
              name="lucidePlus"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">
              {{ t('New.M') }} {{ t('business-partner-portal.supplier-document.SupplierDocument') }}
            </span>
          </a>
          <au-table-filters
            [columns]="filterableColumns()"
            (filtersChange)="paginated.setFilters($event)"
          />
          <au-column-toggle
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
        [loading]="paginated.loading()"
        [emptyMessage]="t('business-partner-portal.supplier-document.NoSupplierDocumentsFound')"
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
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly account = inject(CurrentAccountService);
  private readonly injector = inject(Injector);

  // widgets

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state
  private readonly dataResolved = this.route.snapshot.data['pagination'] as
    | {
        pagination: DataTableData<BusinessPartnerPortalSupplierDocument>;
        legalEntityOptions: BusinessPartnerPortalLegalEntity[];
        purchaseInvoiceHeaderOptions: BusinessPartnerPortalPurchaseInvoiceHeader[];
      }
    | undefined;

  // columns
  private readonly baseColumns = getSupplierDocumentStandaloneColumns({
    translator: this.transloco,
  });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);
  private readonly relations = getRelationsNode(this.baseColumns);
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
            onRequestEdit: (supplierDocument: BusinessPartnerPortalSupplierDocument) =>
              this.onEdit(supplierDocument),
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
    ...this.baseColumns,
  ];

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
    relations: () => this.relations,
  });

  // permission gates
  protected readonly canUpload = computed(() =>
    this.account.hasPermission('businessPartnerPortal.supplierDocument.create'),
  );

  // legal-entity options for the upload dialog's picker
  protected readonly legalEntityOptions = signal<BusinessPartnerPortalLegalEntity[]>(
    this.dataResolved?.legalEntityOptions ?? [],
  );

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

  onEdit(supplierDocument: BusinessPartnerPortalSupplierDocument) {
    this.router.navigate(['/business-partner-portal/supplier-document/edit', supplierDocument.id]);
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
