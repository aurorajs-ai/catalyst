import { Component, input, output } from '@angular/core';
import { PdfViewer } from '@aurora/components/pdf-viewer';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideExternalLink } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { type SupplierDocumentKind } from '../features/purchase-invoice-header-supplier-document.view';

/**
 * The linked supplier document next to the invoice: a PDF in the shared viewer, a JPG or PNG as an
 * image. Presentational: it shows the url it is given, and reports an image that fails to load.
 * Keeping that url alive (it is signed and expires) belongs to the container.
 */
@Component({
  selector: 'au-purchase-invoice-document-panel',
  imports: [TranslocoDirective, PdfViewer, HlmButtonImports, HlmTooltipImports, NgIcon],
  providers: [
    provideTranslocoScope('business-partner-portal'),
    provideIcons({ lucideExternalLink }),
  ],
  host: { class: 'flex h-full min-h-0 flex-col' },
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      @if (kind(); as documentKind) {
        <!-- A PDF opens from its viewer toolbar; any other file opens from this bar. -->
        @if (documentNumber() || (src() && documentKind !== 'pdf')) {
          <div
            data-testid="document-header"
            class="flex items-center justify-between gap-2 border-b px-3 py-2 text-sm"
          >
            <p class="min-w-0 truncate">
              @if (documentNumber()) {
                <span class="text-muted-foreground">
                  {{ t('business-partner-portal.supplier-document.DocumentNumber') }}:
                </span>
                {{ documentNumber() }}
              }
            </p>
            @if (documentKind !== 'pdf' && src(); as href) {
              <a
                data-testid="open-document"
                [href]="href"
                hlmBtn
                variant="outline"
                size="sm"
                target="_blank"
                rel="noopener"
              >
                {{ t('business-partner-portal.purchase-invoice-header.OpenDocument') }}
              </a>
            }
          </div>
        }
        <div class="min-h-0 flex-1 overflow-auto">
          @if (src(); as url) {
            @switch (documentKind) {
              @case ('pdf') {
                <au-pdf-viewer
                  class="block h-full"
                  [src]="url"
                  borderless
                  hideSinglePageThumbnails
                >
                  <a
                    data-testid="open-document"
                    [attr.aria-label]="
                      t('business-partner-portal.purchase-invoice-header.OpenDocument')
                    "
                    [href]="url"
                    [hlmTooltip]="t('business-partner-portal.purchase-invoice-header.OpenDocument')"
                    hlmBtn
                    variant="outline"
                    size="icon-sm"
                    target="_blank"
                    rel="noopener"
                  >
                    <ng-icon name="lucideExternalLink" />
                  </a>
                </au-pdf-viewer>
              }
              @case ('image') {
                <img
                  class="mx-auto max-w-full"
                  [src]="url"
                  [alt]="alt()"
                  (error)="onImageError()"
                  (load)="onImageLoad()"
                />
              }
              @default {
                <p class="text-muted-foreground p-4 text-sm">
                  {{
                    t('business-partner-portal.purchase-invoice-header.DocumentPreviewUnavailable')
                  }}
                </p>
              }
            }
          } @else {
            <p class="text-muted-foreground p-4 text-sm">
              {{ t('business-partner-portal.purchase-invoice-header.DocumentFileMissing') }}
            </p>
          }
        </div>
      } @else {
        <p class="text-muted-foreground p-4 text-sm">
          {{ t('business-partner-portal.purchase-invoice-header.NoSupplierDocumentLinked') }}
        </p>
      }
    </ng-container>
  `,
})
export class PurchaseInvoiceDocumentPanel {
  // inputs
  /** Null when no document is linked. */
  readonly kind = input<SupplierDocumentKind | null>(null);
  readonly src = input<string | null>(null);
  readonly alt = input('');
  readonly documentNumber = input('');

  // outputs
  /** The image did not load, typically because its signed url expired. */
  readonly imageError = output<void>();

  /** An image that fails again right after a new url is not reported twice. */
  private reported = false;

  protected onImageError(): void {
    if (this.reported) return;

    this.reported = true;
    this.imageError.emit();
  }

  protected onImageLoad(): void {
    this.reported = false;
  }
}
