/**
 * Upload dialog for `supplier-document`. Migrated from the legacy
 * `SupplierDocumentUploadDialogComponent` (Material dialog + `au-file-upload`
 * + REST `ProgressUploaderService.uploadFiles`) to a Spartan `hlm-dialog` +
 * native file input/drag-drop + the GraphQL-Upload variant of
 * `ProgressUploaderService` (see `@aurora/components/progress-uploader`).
 *
 * Scope: this dialog uses `businessPartnerPortalUploadFilesSupplierDocument`
 * (the ADMIN variant — explicit `businessPartnerId`/`tenantId`), because this
 * module only serves the admin-side list
 * (`business-partner-portal.routes.ts` declares no supplier self-service
 * route). The `...Tenant` variant (derives the caller's own partner from
 * `CurrentAccount`, no business-partner picker) is for a future supplier
 * portal front-end and is intentionally left unwired here.
 *
 * The backend handler accepts exactly ONE file per call (`file` is a single
 * jsonb column on the aggregate — see
 * `business-partner-portal-upload-files-supplier-document.handler.ts`), so
 * dropping N files creates N separate supplier-document rows, one call per
 * file via `ProgressUploaderService.uploadFiles`.
 */
import {
  Component,
  inject,
  Injector,
  input,
  output,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { ProgressUploaderService, SearchSelect, ToOptionsPipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCloudUpload, lucideX } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type BusinessPartnerPortalBusinessPartner } from '@src/src/app/aurora.types';
import { mutateUploadFilesSupplierDocument } from '../data-access/supplier-document-actions.fetcher';

/** Outcome of a batch upload — emitted only when at least one file succeeded. */
export interface SupplierDocumentUploadResult {
  successCount: number;
  failureCount: number;
}

@Component({
  selector: 'au-supplier-document-upload-dialog',
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmDialogImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmLabelImports,
    HlmSpinnerImports,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [
    provideIcons({ lucideCloudUpload, lucideX }),
    provideTranslocoScope('business-partner-portal'),
  ],
  template: `
    <hlm-dialog
      [state]="open() ? 'open' : 'closed'"
      (closed)="onCancel()"
    >
      <hlm-dialog-content *hlmDialogPortal="let ctx">
        <ng-container *transloco="let t; scope: 'business-partner-portal'">
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ t('business-partner-portal.supplier-document.UploadTitle') }}
            </h3>
            <p hlmDialogDescription>
              {{ t('business-partner-portal.supplier-document.UploadDescription') }}
            </p>
          </hlm-dialog-header>

          <div class="space-y-4">
            <hlm-field>
              <label
                hlmLabel
                for="uploadBusinessPartnerId"
              >
                {{ t('business-partner-portal.supplier-document.BusinessPartnerId') }}
                <span
                  aria-hidden="true"
                  class="text-muted-foreground/70 align-top text-xs"
                >
                  *
                </span>
              </label>
              <au-search-select
                aria-required="true"
                [(value)]="businessPartnerId"
                [inputId]="'uploadBusinessPartnerId'"
                [options]="businessPartnerOptions() | toOptions: '{tin}'"
                [placeholder]="t('Select')"
                [emptyMessage]="t('NoResults')"
              />
            </hlm-field>

            <div
              class="border-muted-foreground/25 hover:border-muted-foreground/50 flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed px-6 py-8 text-center transition-colors"
              [class.border-primary]="dragOver()"
              (dragover)="onDragOver($event)"
              (dragleave)="dragOver.set(false)"
              (drop)="onDrop($event)"
            >
              <ng-icon
                name="lucideCloudUpload"
                class="text-muted-foreground text-2xl"
              />
              <p class="text-muted-foreground text-sm">
                {{ t('business-partner-portal.supplier-document.DropFilesHere') }}
              </p>
              <button
                type="button"
                hlmBtn
                variant="outline"
                size="sm"
                (click)="fileInput.click()"
              >
                {{ t('business-partner-portal.supplier-document.BrowseFiles') }}
              </button>
              <input
                #fileInput
                type="file"
                class="hidden"
                multiple
                (change)="onFilesSelected($event)"
              />
            </div>

            @if (pendingFiles().length > 0) {
              <ul class="space-y-1">
                @for (file of pendingFiles(); track file.name; let i = $index) {
                  <li class="flex items-center justify-between gap-2 text-sm">
                    <span class="truncate">{{ file.name }}</span>
                    <button
                      type="button"
                      class="h-6 w-6 p-0.5"
                      hlmBtn
                      variant="ghost"
                      (click)="removeFile(i)"
                    >
                      <ng-icon name="lucideX" />
                    </button>
                  </li>
                }
              </ul>
            }
          </div>

          <hlm-dialog-footer class="mt-4">
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              type="button"
              [disabled]="!canUpload() || uploading()"
              hlmBtn
              (click)="onUpload()"
            >
              @if (uploading()) {
                <hlm-spinner class="mr-2 text-sm" />
              }
              {{ t('business-partner-portal.supplier-document.Upload') }}
            </button>
          </hlm-dialog-footer>
        </ng-container>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class SupplierDocumentUploadDialogComponent {
  private readonly injector = inject(Injector);
  private readonly uploader = inject(ProgressUploaderService);
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly open = input(false);
  readonly businessPartnerOptions = input<BusinessPartnerPortalBusinessPartner[]>([]);

  // outputs
  // Only emitted when at least one file succeeded — the caller uses
  // `failureCount` to distinguish a full success from a partial one.
  readonly uploaded = output<SupplierDocumentUploadResult>();
  readonly cancel = output<void>();

  // internal form state
  protected readonly businessPartnerId = signal<string | null>(null);
  protected readonly pendingFiles = signal<File[]>([]);
  protected readonly dragOver = signal(false);
  protected readonly uploading = signal(false);

  protected canUpload(): boolean {
    return this.businessPartnerId() !== null && this.pendingFiles().length > 0;
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length > 0) {
      this.pendingFiles.update((current) => [...current, ...files]);
    }
  }

  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length > 0) {
      this.pendingFiles.update((current) => [...current, ...files]);
    }
    input.value = '';
  }

  protected removeFile(index: number): void {
    this.pendingFiles.update((current) => current.filter((_, i) => i !== index));
  }

  protected onUpload(): void {
    const businessPartner = this.businessPartnerOptions().find(
      (candidate) => candidate.id === this.businessPartnerId(),
    );
    const files = this.pendingFiles();
    if (!businessPartner || files.length === 0) return;

    this.uploading.set(true);

    // `mutateUploadFilesSupplierDocument` calls `inject(Apollo)` internally;
    // it is invoked from `ProgressUploaderService.uploadFiles`'s callback,
    // outside this component's synchronous constructor frame, so it must
    // re-enter the injection context explicitly (mirrors report-catalog's
    // `toggleReportFavorite` call site).
    runInInjectionContext(this.injector, () =>
      this.uploader
        .uploadFiles(files, (file) =>
          mutateUploadFilesSupplierDocument({
            id: crypto.randomUUID(),
            tenantId: businessPartner.tenantId,
            businessPartnerId: businessPartner.id,
            file,
            relativePathSegments: ['business-partner-portal', 'supplier-document', file.name],
          }),
        )
        .subscribe((results) => {
          this.uploading.set(false);

          // `uploadFiles` never errors the stream — each per-file failure is
          // caught internally and surfaces as `null` here (and as an ERROR
          // status in the progress panel). Only report success to the caller
          // when at least one file actually made it through; otherwise every
          // upload silently "succeeded" even on total failure.
          const successCount = results.filter((result) => result !== null).length;
          const failureCount = results.length - successCount;

          if (successCount === 0) {
            toast.error(
              this.transloco.translate('business-partner-portal.supplier-document.UploadAllFailed'),
            );
            // Keep the dialog open with the same file selection so the user
            // can inspect the per-file errors (progress panel) and retry.
            return;
          }

          this.pendingFiles.set([]);
          this.businessPartnerId.set(null);
          this.uploaded.emit({ successCount, failureCount });
        }),
    );
  }

  protected onCancel(): void {
    this.cancel.emit();
  }
}
