/**
 * Back-office upload dialog for `supplier-document` (reception channel MANUAL).
 *
 * The operator drops (or browses) several PDF/JPG/PNG files and picks the receiving legal entity
 * ("sociedad") once: it is applied to every file, and the documents arrive without a supplier or
 * tenant (a downstream flow identifies them later). Uses
 * `businessPartnerPortalUploadFilesSupplierDocument`, which accepts exactly ONE file per call, so
 * N files make N calls through `ProgressUploaderService.uploadFiles`; a failing file never stops
 * the others.
 *
 * The per-file status is shown by the shared `au-progress-uploader` panel, not by this dialog. The
 * upload keeps running after the dialog closes because this component lives in the list template,
 * not inside the dialog's portal.
 *
 * The `...Tenant` variant (the supplier's own upload, derived from `CurrentAccount`) is for a
 * future supplier portal front-end and is intentionally left unwired here.
 */
import {
  Component,
  computed,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { ProgressUploaderService, SearchSelect, ToOptionsPipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCloudUpload, lucideFile, lucideX } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { type BusinessPartnerPortalLegalEntity } from '@src/src/app/aurora.types';
import { mutateUploadFilesSupplierDocument } from '../data-access/supplier-document-actions.fetcher';
import {
  partitionSupplierDocumentUploadFiles,
  SUPPLIER_DOCUMENT_UPLOAD_ACCEPT,
} from './supplier-document-upload.helpers';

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
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [
    provideIcons({ lucideCloudUpload, lucideFile, lucideX }),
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

          <!-- min-w-0: a grid item grows to its longest file name otherwise, pushing the content out of the dialog. -->
          <div class="min-w-0 space-y-4">
            <hlm-field>
              <label hlmFieldLabel>
                {{ t('business-partner-portal.supplier-document.LegalEntityId') }}
                <span
                  aria-hidden="true"
                  class="text-muted-foreground/70 align-top text-xs"
                >
                  *
                </span>
              </label>
              <au-search-select
                aria-required="true"
                [(value)]="legalEntityId"
                [inputId]="'uploadLegalEntityId'"
                [options]="legalEntityOptions() | toOptions: '{tin} - {name}'"
                [placeholder]="t('Select')"
                [emptyMessage]="t('NoResults')"
              />
            </hlm-field>

            <div
              data-testid="upload-drop-zone"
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
              <p class="text-muted-foreground text-xs">
                {{ t('business-partner-portal.supplier-document.UploadFormatHint') }}
              </p>
              <input
                #fileInput
                type="file"
                class="hidden"
                [accept]="accept"
                multiple
                (change)="onFilesSelected($event)"
              />
            </div>

            @if (rejectedNames().length > 0) {
              <p
                role="alert"
                class="text-destructive text-sm"
              >
                {{
                  t('business-partner-portal.supplier-document.UploadRejectedFiles', {
                    files: rejectedNames().join(', '),
                  })
                }}
              </p>
            }

            @if (files().length > 0) {
              <ul class="max-h-60 space-y-1 overflow-y-auto">
                @for (file of files(); track file) {
                  <li
                    data-testid="upload-row"
                    class="flex items-center justify-between gap-2 text-sm"
                  >
                    <span class="flex min-w-0 items-center gap-2">
                      <ng-icon
                        name="lucideFile"
                        class="text-muted-foreground"
                      />
                      <span class="truncate">{{ file.name }}</span>
                    </span>
                    <button
                      type="button"
                      class="h-6 w-6 p-0.5"
                      hlmBtn
                      variant="ghost"
                      (click)="removeFile(file)"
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
              data-testid="upload-submit"
              type="button"
              [disabled]="!canUpload()"
              hlmBtn
              (click)="onUpload()"
            >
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
  readonly legalEntityOptions = input<BusinessPartnerPortalLegalEntity[]>([]);

  // outputs
  // Emitted when the batch settles with at least one success, so the caller can refresh its list;
  // `failureCount` tells a full success from a partial one.
  readonly uploaded = output<SupplierDocumentUploadResult>();
  // Emitted as soon as the batch is handed to the uploader: the caller closes the dialog.
  readonly uploadStarted = output<void>();
  readonly cancel = output<void>();

  protected readonly accept = SUPPLIER_DOCUMENT_UPLOAD_ACCEPT;

  // internal form state
  // The only legal entity is preselected, so the common single-company setup needs no pick.
  private readonly defaultLegalEntityId = computed(() => {
    const options = this.legalEntityOptions();
    return options.length === 1 ? options[0].id : null;
  });
  protected readonly legalEntityId = linkedSignal<string | null>(() => this.defaultLegalEntityId());
  protected readonly files = signal<File[]>([]);
  protected readonly rejectedNames = signal<string[]>([]);
  protected readonly dragOver = signal(false);

  protected canUpload(): boolean {
    return this.legalEntityId() !== null && this.files().length > 0;
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    this.addFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.addFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  private addFiles(files: File[]): void {
    if (files.length === 0) return;
    const { accepted, rejected } = partitionSupplierDocumentUploadFiles(files);
    this.rejectedNames.set(rejected.map((file) => file.name));
    if (accepted.length > 0) {
      this.files.update((current) => [...current, ...accepted]);
    }
  }

  protected removeFile(file: File): void {
    this.files.update((current) => current.filter((candidate) => candidate !== file));
  }

  protected onUpload(): void {
    const legalEntityId = this.legalEntityId();
    const files = this.files();
    if (legalEntityId === null || files.length === 0) return;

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
            legalEntityId,
            file,
            relativePathSegments: ['business-partner-portal', 'supplier-document', file.name],
          }),
        )
        .subscribe((results) => {
          // `uploadFiles` never errors the stream — each per-file failure is
          // caught internally and surfaces as `null` here.
          const successCount = results.filter((result) => result !== null).length;

          if (successCount === 0) {
            toast.error(
              this.transloco.translate('business-partner-portal.supplier-document.UploadAllFailed'),
            );
            return;
          }

          this.uploaded.emit({ successCount, failureCount: results.length - successCount });
        }),
    );

    this.resetState();
    this.uploadStarted.emit();
  }

  private resetState(): void {
    this.files.set([]);
    this.rejectedNames.set([]);
    this.legalEntityId.set(this.defaultLegalEntityId());
  }

  protected onCancel(): void {
    this.resetState();
    this.cancel.emit();
  }
}
