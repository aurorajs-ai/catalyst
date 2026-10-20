/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { listContainerClass, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePencil, lucideReceipt } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmResizableImports } from '@spartan-ng/helm/resizable';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { firstValueFrom, take } from 'rxjs';
import {
  canApproveAndReprocess,
  extractedStateIdOf,
  isInvoiceEditable,
  type ReviewSavePayload,
} from '../data-access/purchase-invoice-review.derive';
import {
  readPurchaseInvoiceForReview,
  readSupplierDocumentFileUrl,
  savePurchaseInvoiceReview,
  transitionPurchaseInvoice,
} from '../data-access/purchase-invoice-review.fetcher';
import { PurchaseInvoiceDocumentPanel } from '../ui/purchase-invoice-document-panel.component';
import { PurchaseInvoiceHeaderFormComponent } from './purchase-invoice-header-form.component';
// #region customizations
import { resolveSupplierDocumentView } from './purchase-invoice-header-supplier-document.view';
import { PurchaseInvoiceHeaderTimeline } from './purchase-invoice-header-timeline.component';
import { buildPurchaseInvoiceTimeline } from './purchase-invoice-header-timeline.view';
// #endregion

/** The signed url lives 10 minutes (BR-BPP-SUPPLIER-DOCUMENT-004): renew it a minute before. */
const RENEW_DOCUMENT_URL_AFTER_MS = 9 * 60 * 1000;

/**
 * The review screen of a purchase invoice. It always opens read-only, with the linked document on
 * one side and the invoice as tables on the other; Modificar switches the whole invoice to edit
 * and Guardar / Cancelar bring it back to read-only. The invoice itself lives in the form.
 */
@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmResizableImports,
    HlmSpinnerImports,
    PurchaseInvoiceDocumentPanel,
    PurchaseInvoiceHeaderFormComponent,
    PurchaseInvoiceHeaderTimeline,
  ],
  providers: [
    provideIcons({ lucidePencil, lucideReceipt }),
    provideTranslocoScope('business-partner-portal'),
  ],
  host: { class: 'block' },
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div [class]="containerClass">
        <!-- Header -->
        <div
          data-testid="page-header"
          class="mb-2 flex items-center justify-between gap-4"
        >
          <div>
            <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <ng-icon
                name="lucideReceipt"
                class="text-[1em]"
              />
              {{ t('business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeader') }}
            </h1>
            <p class="text-muted-foreground mt-1 text-sm">
              {{ t('business-partner-portal.purchase-invoice-header.ReviewSubtitle') }}
            </p>
          </div>

          <!-- Toolbar -->
          <div class="flex items-center gap-2">
            @if (mode() === 'edit') {
              <button
                data-testid="cancel-button"
                type="button"
                variant="outline"
                size="sm"
                hlmBtn
                (click)="onCancel(form)"
              >
                {{ t('Cancel') }}
              </button>
              <button
                data-testid="save-button"
                type="button"
                [disabled]="saving()"
                size="sm"
                hlmBtn
                (click)="form.submit()"
              >
                @if (saving()) {
                  <hlm-spinner class="text-sm" />
                }
                {{ t('Save') }}
              </button>
            } @else {
              <!-- #region customizations -->
              @if (showApproveAndReprocess()) {
                <button
                  data-testid="approve-reprocess-button"
                  type="button"
                  [disabled]="transitioning()"
                  variant="outline"
                  size="sm"
                  hlmBtn
                  (click)="onApproveAndReprocess()"
                >
                  @if (transitioning()) {
                    <hlm-spinner class="text-sm" />
                  }
                  {{ t('business-partner-portal.purchase-invoice-header.ApproveAndReprocess') }}
                </button>
              }
              <!-- #endregion -->
              @if (canModify()) {
                <button
                  data-testid="modify-button"
                  type="button"
                  size="sm"
                  hlmBtn
                  (click)="onModify()"
                >
                  <ng-icon name="lucidePencil" />
                  {{ t('business-partner-portal.purchase-invoice-header.Modify') }}
                </button>
              }
            }
          </div>
        </div>

        <!-- Invoice | document -->
        <div class="h-[calc(100svh-12rem)] min-h-[32rem] overflow-hidden rounded-lg border">
          <hlm-resizable-group direction="horizontal">
            <hlm-resizable-panel
              defaultSize="55"
              minSize="30"
            >
              <div class="flex h-full flex-col gap-4 overflow-auto p-4">
                <au-purchase-invoice-header-form
                  #form
                  [fiscalPositionOptions]="fiscalPositionOptions()"
                  [initial]="invoice()"
                  [legalEntityOptions]="legalEntityOptions()"
                  [mode]="mode()"
                  [paymentMethodOptions]="paymentMethodOptions()"
                  (save)="onSave($event)"
                />

                <!-- #region customizations -->
                <!-- Trace card: state history and trace events, newest first -->
                <section hlmCard>
                  <div hlmCardHeader>
                    <h3 hlmCardTitle>
                      {{ t('business-partner-portal.purchase-invoice-header.Timeline') }}
                    </h3>
                    <p hlmCardDescription>
                      {{ t('business-partner-portal.purchase-invoice-header.TimelineDescription') }}
                    </p>
                  </div>
                  <div hlmCardContent>
                    <au-purchase-invoice-header-timeline [entries]="timelineEntries()" />
                  </div>
                </section>
                <!-- #endregion -->
              </div>
            </hlm-resizable-panel>
            <hlm-resizable-handle withHandle />
            <hlm-resizable-panel
              defaultSize="45"
              minSize="25"
            >
              <au-purchase-invoice-document-panel
                [alt]="
                  t('business-partner-portal.purchase-invoice-header.DocumentImageAlt', {
                    number: supplierDocumentView()?.documentNumber,
                  })
                "
                [documentNumber]="supplierDocumentView()?.documentNumber ?? ''"
                [kind]="supplierDocumentView()?.kind ?? null"
                [src]="documentUrl()"
                (imageError)="renewDocumentUrl()"
              />
            </hlm-resizable-panel>
          </hlm-resizable-group>
        </div>
      </div>
    </ng-container>
  `,
})
export default class PurchaseInvoiceHeaderDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly containerClass = listContainerClass('standalone');

  // signals
  readonly mode = signal<'view' | 'edit'>('view');
  protected readonly saving = signal(false);
  protected readonly invoice = signal<BusinessPartnerPortalPurchaseInvoiceHeader | null>(null);

  readonly legalEntityOptions = signal<BusinessPartnerPortalLegalEntity[]>([]);
  readonly fiscalPositionOptions = signal<FiscalPosition[]>([]);
  readonly paymentMethodOptions = signal<BusinessPartnerPortalPaymentMethod[]>([]);

  // #region customizations
  protected readonly canModify = computed(() => isInvoiceEditable(this.invoice()));
  protected readonly transitioning = signal(false);
  private readonly extractedStateId = computed(() => extractedStateIdOf(this.invoice()));
  protected readonly showApproveAndReprocess = computed(
    () => canApproveAndReprocess(this.invoice()) && this.extractedStateId() !== null,
  );
  protected readonly supplierDocumentView = computed(() =>
    resolveSupplierDocumentView(this.invoice()),
  );
  protected readonly timelineEntries = computed(() => buildPurchaseInvoiceTimeline(this.invoice()));
  /**
   * The signed url of the file. The header read never signs it, so it only comes from reading the
   * document; it expires, so it is renewed and never stored.
   */
  protected readonly documentUrl = signal<string | null>(null);
  private readonly documentId = computed(() => this.supplierDocumentView()?.id ?? null);
  // #endregion

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.PurchaseInvoiceHeaders',
      link: '/business-partner-portal/purchase-invoice-header',
    },
    { translation: 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: BusinessPartnerPortalPurchaseInvoiceHeader | null;
          legalEntityOptions?: BusinessPartnerPortalLegalEntity[];
          fiscalPositionOptions?: FiscalPosition[];
          paymentMethodOptions?: BusinessPartnerPortalPaymentMethod[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.invoice.set(data.item);
    }
    this.legalEntityOptions.set(data?.legalEntityOptions ?? []);
    this.fiscalPositionOptions.set(data?.fiscalPositionOptions ?? []);
    this.paymentMethodOptions.set(data?.paymentMethodOptions ?? []);

    // The document is read as soon as there is one, and again if the invoice links another.
    effect(() => {
      const documentId = this.documentId();
      this.documentUrl.set(null);
      if (documentId) untracked(() => this.renewDocumentUrl());
    });

    // Every new url (the first, or a renewed one) starts the next countdown.
    effect((onCleanup) => {
      if (!this.documentUrl()) return;

      const timer = setTimeout(() => this.renewDocumentUrl(), RENEW_DOCUMENT_URL_AFTER_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  // #region customizations
  protected onModify(): void {
    this.mode.set('edit');
  }

  protected onCancel(form: PurchaseInvoiceHeaderFormComponent): void {
    form.reset();
    this.mode.set('view');
  }

  /** Reads the document again: every read signs a new url. */
  protected renewDocumentUrl(): void {
    const documentId = this.supplierDocumentView()?.id;
    if (!documentId) return;

    runInInjectionContext(this.injector, () => readSupplierDocumentFileUrl(documentId))
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe((renewed) => {
        if (renewed) this.documentUrl.set(renewed);
      });
  }

  /** After the save the invoice is read again, so the screen shows what is stored now. */
  async onSave(payload: ReviewSavePayload): Promise<void> {
    this.saving.set(true);
    try {
      const saved = await firstValueFrom(
        runInInjectionContext(this.injector, () => savePurchaseInvoiceReview(payload)),
      );
      // The save is done: a failed or empty re-read (a rule may have deleted the invoice after the
      // commit) falls back to the save response instead of undoing the success.
      const stored = await firstValueFrom(
        runInInjectionContext(this.injector, () => readPurchaseInvoiceForReview(payload.id)),
      ).catch(() => null);
      this.invoice.set(stored ?? (saved as unknown as BusinessPartnerPortalPurchaseInvoiceHeader));
      this.mode.set('view');
      toast.success(
        `${this.transloco.translate('Saved.M')} ${this.transloco.translate('Successfully')}`,
      );
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER; the reviewer stays in edit with what was typed
    } finally {
      this.saving.set(false);
    }
  }

  /**
   * Sends the invoice back to EXTRACTED so the identification runs again; that run counts as the
   * review of the discrepancies. The invoice is read again to show the state the run left it in.
   */
  async onApproveAndReprocess(): Promise<void> {
    const invoice = this.invoice();
    const toStateId = this.extractedStateId();
    if (!invoice || !toStateId) return;

    this.transitioning.set(true);
    try {
      const transitioned = await firstValueFrom(
        runInInjectionContext(this.injector, () =>
          transitionPurchaseInvoice(invoice.id, toStateId),
        ),
      );
      // The transition is done: a failed or empty re-read (a rule may have deleted the invoice)
      // falls back to the operation's answer instead of undoing the success.
      const stored = await firstValueFrom(
        runInInjectionContext(this.injector, () => readPurchaseInvoiceForReview(invoice.id)),
      ).catch(() => null);
      this.invoice.set(stored ?? transitioned);
      toast.success(
        this.transloco.translate(
          'business-partner-portal.purchase-invoice-header.ApproveAndReprocessSuccess',
        ),
      );
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER; the screen keeps the invoice as it was
    } finally {
      this.transitioning.set(false);
    }
  }
  // #endregion
}
