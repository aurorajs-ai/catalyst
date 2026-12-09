/**
 * Read-only detail dialog for `supplier-document`, opened from the "View" row action. The five
 * fields come from the list row; the download link needs a SIGNED url, which the list does not
 * carry (only find-by-id signs `file.url`), so the dialog reads the document by id on every open.
 */
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  input,
  output,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core';
import {
  deriveLanguageLoadedSignal,
  queryFindById,
  resolveEnumLabel,
  resolveStorageFileUrl,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { type BusinessPartnerPortalSupplierDocument } from '@src/src/app/aurora.types';
import { type Subscription } from 'rxjs';
import { SUPPLIER_DOCUMENT_DETAIL_CONFIG } from '../data-access/supplier-document.detail-config';
import { SUPPLIER_DOCUMENT_STATUS_I18N_PREFIX } from '../supplier-document.status';
import { SupplierDocumentStatusBadge } from './supplier-document-status-badge.component';

const RECEPTION_CHANNEL_PREFIX = 'business-partner-portal.supplier-document.ReceptionChannel';
const DOCUMENT_TYPE_PREFIX = 'business-partner-portal.supplier-document.DocumentType';

@Component({
  selector: 'au-supplier-document-detail-dialog',
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmDialogImports,
    HlmButtonImports,
    SupplierDocumentStatusBadge,
  ],
  providers: [provideIcons({ lucideDownload }), provideTranslocoScope('business-partner-portal')],
  template: `
    <hlm-dialog
      [state]="open() ? 'open' : 'closed'"
      (closed)="cancel.emit()"
    >
      <hlm-dialog-content *hlmDialogPortal="let ctx">
        <ng-container *transloco="let t; scope: 'business-partner-portal'">
          <hlm-dialog-header>
            <h3 hlmDialogTitle>
              {{ t('View') }} {{ t('business-partner-portal.supplier-document.SupplierDocument') }}
            </h3>
          </hlm-dialog-header>

          <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
            <dt class="text-muted-foreground">
              {{ t('business-partner-portal.supplier-document.RowId') }}
            </dt>
            <dd data-testid="row-id">{{ document()?.rowId }}</dd>

            <dt class="text-muted-foreground">
              {{ t('business-partner-portal.supplier-document.Status') }}
            </dt>
            <dd>
              <au-supplier-document-status-badge [status]="document()?.status" />
            </dd>

            <dt class="text-muted-foreground">
              {{ t('business-partner-portal.supplier-document.ReceptionChannel') }}
            </dt>
            <dd>{{ receptionChannelLabel() }}</dd>

            <dt class="text-muted-foreground">
              {{ t('business-partner-portal.supplier-document.LegalEntity') }}
            </dt>
            <dd>{{ document()?.legalEntity?.name }}</dd>

            <dt class="text-muted-foreground">
              {{ t('business-partner-portal.supplier-document.DocumentType') }}
            </dt>
            <dd>{{ documentTypeLabel() }}</dd>
          </dl>

          <hlm-dialog-footer class="mt-4">
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('Close') }}
            </button>
            @if (fileUrl(); as url) {
              <a
                data-testid="download-file"
                [href]="url"
                hlmBtn
                target="_blank"
                rel="noopener"
              >
                <ng-icon
                  name="lucideDownload"
                  class="text-[1em]"
                />
                {{ t('business-partner-portal.supplier-document.DownloadFile') }}
              </a>
            }
          </hlm-dialog-footer>
        </ng-container>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class SupplierDocumentDetailDialogComponent {
  // injections
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly open = input(false);
  readonly document = input<BusinessPartnerPortalSupplierDocument | null>(null);

  // outputs
  readonly cancel = output<void>();

  // state
  /** Signed url from the by-id read; null while loading or when the document has no file. */
  protected readonly fileUrl = signal<string | null>(null);
  private readSubscription: Subscription | null = null;

  private readonly languageLoaded = deriveLanguageLoadedSignal(
    this.transloco,
    signal(SUPPLIER_DOCUMENT_STATUS_I18N_PREFIX).asReadonly(),
  );

  protected readonly receptionChannelLabel = computed(() => {
    this.languageLoaded();
    return resolveEnumLabel(
      this.transloco,
      RECEPTION_CHANNEL_PREFIX,
      this.document()?.receptionChannel,
    );
  });

  protected readonly documentTypeLabel = computed(() => {
    this.languageLoaded();
    return resolveEnumLabel(this.transloco, DOCUMENT_TYPE_PREFIX, this.document()?.documentType);
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.readSubscription?.unsubscribe());

    // Every false→true transition of [open] re-reads: the signed url expires in minutes, so a
    // url kept from a previous open could be dead.
    effect(() => {
      const doc = this.document();
      if (!this.open() || !doc) {
        untracked(() => this.reset());
        return;
      }
      untracked(() => this.loadSignedUrl(doc.id));
    });
  }

  private reset(): void {
    this.readSubscription?.unsubscribe();
    this.readSubscription = null;
    this.fileUrl.set(null);
  }

  /**
   * Reads the document by id to obtain its signed file url. The row url from the list is never
   * used: it is the canonical, unsigned reference.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-022
   */
  private loadSignedUrl(id: string): void {
    this.reset();
    this.readSubscription = runInInjectionContext(this.injector, () =>
      queryFindById(
        SUPPLIER_DOCUMENT_DETAIL_CONFIG.queryObject,
        SUPPLIER_DOCUMENT_DETAIL_CONFIG.objectKey,
        id,
      ),
    ).subscribe((signed) => {
      // `file` is a JSON scalar (typed `any` in aurora.types).
      const file = signed?.file as { url?: string } | null | undefined;
      this.fileUrl.set(resolveStorageFileUrl(file?.url));
    });
  }
}
