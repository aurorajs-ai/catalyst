/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.module.yaml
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
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { formatIsoDate, listContainerClass, useBreadcrumbs } from '@aurora';
import { ScreenContextService } from '@aurora/modules/screen-context';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePencil, lucideReceipt, lucideTriangleAlert } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmResizableImports } from '@spartan-ng/helm/resizable';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import {
  catchError,
  finalize,
  firstValueFrom,
  map,
  of,
  switchMap,
  take,
  type Observable,
} from 'rxjs';
import {
  REVIEW_ACTION_LABEL_KEYS,
  REVIEW_SCREEN_ID,
  reviewScreenActions,
  reviewScreenIssues,
  reviewScreenStatus,
} from '../data-access/purchase-invoice-review-context.derive';
import {
  flowActionsOf,
  formatAmount,
  isInvoiceEditable,
  type ReviewFlowAction,
  type ReviewSavePayload,
} from '../data-access/purchase-invoice-review.derive';
import {
  acceptReviewPurchaseInvoice,
  forceDuplicatePurchaseInvoice,
  readPurchaseInvoiceForReview,
  readSupplierDocumentFileUrl,
  releaseHoldPurchaseInvoice,
  reprocessPurchaseInvoice,
  savePurchaseInvoiceReview,
} from '../data-access/purchase-invoice-review.fetcher';
import { PurchaseInvoiceDocumentPanel } from '../ui/purchase-invoice-document-panel.component';
import { PurchaseInvoiceHeaderFormComponent } from './purchase-invoice-header-form.component';
import { PurchaseInvoiceHeaderStateBadge } from './purchase-invoice-header-state-badge.component';
// #region customizations
import { resolveSupplierDocumentView } from './purchase-invoice-header-supplier-document.view';
import { PurchaseInvoiceHeaderTimeline } from './purchase-invoice-header-timeline.component';
import { buildPurchaseInvoiceTimeline } from './purchase-invoice-header-timeline.view';
// #endregion

/** The signed url lives 10 minutes (BR-BPP-SUPPLIER-DOCUMENT-022): renew it a minute before. */
const RENEW_DOCUMENT_URL_AFTER_MS = 9 * 60 * 1000;

const KEY = 'business-partner-portal.purchase-invoice-header';

/**
 * What each flow action shows and runs. The operations take only the invoice id: the backend, not
 * the screen, decides the target state and who may run them.
 */
const FLOW_ACTION_VIEW: Record<
  ReviewFlowAction,
  {
    testId: string;
    labelKey: string;
    successKey: string;
    run: (id: string) => Observable<BusinessPartnerPortalPurchaseInvoiceHeader>;
  }
> = {
  REPROCESS: {
    testId: 'reprocess-button',
    labelKey: REVIEW_ACTION_LABEL_KEYS.REPROCESS,
    successKey: `${KEY}.ReprocessSuccess`,
    run: reprocessPurchaseInvoice,
  },
  ACCEPT_DUPLICATE: {
    testId: 'accept-duplicate-button',
    labelKey: REVIEW_ACTION_LABEL_KEYS.ACCEPT_DUPLICATE,
    successKey: `${KEY}.AcceptDuplicateSuccess`,
    run: forceDuplicatePurchaseInvoice,
  },
  ACCEPT_REVIEW: {
    testId: 'accept-review-button',
    labelKey: REVIEW_ACTION_LABEL_KEYS.ACCEPT_REVIEW,
    successKey: `${KEY}.AcceptReviewSuccess`,
    run: acceptReviewPurchaseInvoice,
  },
  RELEASE_HOLD: {
    testId: 'release-hold-button',
    labelKey: REVIEW_ACTION_LABEL_KEYS.RELEASE_HOLD,
    successKey: `${KEY}.ReleaseHoldSuccess`,
    run: releaseHoldPurchaseInvoice,
  },
};

/**
 * The key fields of a doubtful document the reviewer confirms, one by one, before accepting the
 * review. They are the ones step 2 checks (BUSINESS_PARTNER_PORTAL_DOUBT_KEY_FIELD_CODES).
 */
const ACCEPT_REVIEW_FIELDS = ['supplierInvoiceNumber', 'invoiceDate', 'totalAmount'] as const;
type AcceptReviewField = (typeof ACCEPT_REVIEW_FIELDS)[number];

/**
 * The review screen of a purchase invoice. It always opens read-only, with the linked document on
 * one side and the invoice as tables on the other; Modificar switches the whole invoice to edit
 * and Guardar / Cancelar bring it back to read-only. The invoice itself lives in the form.
 */
@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmAlertDialogImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmCardImports,
    HlmCheckboxImports,
    HlmResizableImports,
    HlmSpinnerImports,
    PurchaseInvoiceDocumentPanel,
    PurchaseInvoiceHeaderFormComponent,
    PurchaseInvoiceHeaderStateBadge,
    PurchaseInvoiceHeaderTimeline,
  ],
  providers: [
    provideIcons({ lucidePencil, lucideReceipt, lucideTriangleAlert }),
    provideTranslocoScope('business-partner-portal'),
  ],
  host: { class: 'block' },
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div [class]="containerClass">
        <!-- Header -->
        <div
          data-testid="page-header"
          class="mb-3"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideReceipt"
              class="text-[1em]"
            />
            {{ t('business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeader') }}
          </h1>

          <!-- Toolbar -->
          <div
            data-testid="toolbar"
            class="mt-2 flex min-h-8 flex-wrap items-center gap-2"
          >
            <!-- #region customizations — invoice identity, at the height of the actions -->
            @if (invoice(); as current) {
              <div
                data-testid="invoice-identity"
                class="flex min-w-0 items-center gap-2"
              >
                <span
                  data-testid="invoice-number"
                  class="truncate font-mono text-sm font-medium"
                >
                  {{ current.invoiceNumber }}
                </span>
                <span
                  data-testid="invoice-state"
                  hlmBadge
                  variant="outline"
                >
                  <au-purchase-invoice-header-state-badge
                    [nameI18n]="current.state?.nameI18n"
                    [translatedLocales]="current.state?.translatedLocales"
                    [color]="current.state?.color"
                  />
                </span>
                @if (current.erpStatus; as erpStatus) {
                  <span
                    data-testid="invoice-erp-status"
                    [attr.title]="t('ErpStatus')"
                    hlmBadge
                    variant="outline"
                  >
                    <au-purchase-invoice-header-state-badge
                      [nameI18n]="erpStatus.nameI18n"
                      [translatedLocales]="erpStatus.translatedLocales"
                      [color]="erpStatus.color"
                    />
                  </span>
                }
              </div>
            }
            <!-- #endregion customizations -->
            <div class="ml-auto flex shrink-0 items-center gap-2">
              @if (mode() === 'edit') {
                <button
                  data-testid="cancel-button"
                  type="button"
                  variant="outline"
                  size="sm"
                  hlmBtn
                  (click)="onCancel(form)"
                >
                  {{ t(actionLabelKeys.CANCEL) }}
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
                  {{ t(actionLabelKeys.SAVE) }}
                </button>
              } @else {
                <!-- #region customizations -->
                @for (flowAction of flowActions(); track flowAction.action) {
                  <button
                    [attr.data-testid]="flowAction.testId"
                    type="button"
                    [disabled]="runningAction() !== null"
                    variant="outline"
                    size="sm"
                    hlmBtn
                    (click)="onFlowAction(flowAction.action)"
                  >
                    @if (runningAction() === flowAction.action) {
                      <hlm-spinner class="text-sm" />
                    }
                    {{ t(flowAction.labelKey) }}
                  </button>
                }
                <!-- #endregion -->
                @if (canModify()) {
                  <button
                    data-testid="modify-button"
                    type="button"
                    [disabled]="runningAction() !== null"
                    size="sm"
                    hlmBtn
                    (click)="onModify()"
                  >
                    <ng-icon name="lucidePencil" />
                    {{ t(actionLabelKeys.MODIFY) }}
                  </button>
                }
              }
            </div>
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
                <!-- #region customizations -->
                @if (issues().length) {
                  <section
                    data-testid="issues"
                    class="flex flex-wrap items-center gap-2"
                  >
                    <h3 class="text-muted-foreground text-sm font-medium">
                      {{ t('business-partner-portal.purchase-invoice-header.Issues') }}
                    </h3>
                    @for (issue of issues(); track issue) {
                      <!-- Amber like the destructive variant tints red: an issue asks for a review. -->
                      <span
                        data-testid="issue"
                        class="bg-warning/10 text-warning dark:bg-warning/20"
                        hlmBadge
                      >
                        <ng-icon
                          name="lucideTriangleAlert"
                          data-icon="inline-start"
                        />
                        {{ t('business-partner-portal.purchase-invoice-header.Issues.' + issue) }}
                      </span>
                    }
                  </section>
                }
                <!-- #endregion -->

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
                <!-- shrink-0: hlmCard clips its overflow, so the flex column would squeeze it to its header -->
                <section
                  class="shrink-0"
                  hlmCard
                >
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

      <!-- #region customizations -->
      <!-- Reprocess confirmation dialog -->
      <hlm-alert-dialog #reprocessDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('business-partner-portal.purchase-invoice-header.ReprocessConfirmTitle') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                t('business-partner-portal.purchase-invoice-header.ReprocessConfirmDescription', {
                  name: invoice()?.invoiceNumber,
                })
              }}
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
              (click)="runFlowAction('REPROCESS'); ctx.close()"
            >
              {{ t('business-partner-portal.purchase-invoice-header.Reprocess') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>

      <!-- Accept review dialog: the reviewer confirms each key field of the doubtful document -->
      <hlm-alert-dialog #acceptReviewDialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('business-partner-portal.purchase-invoice-header.AcceptReviewConfirmTitle') }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                t('business-partner-portal.purchase-invoice-header.AcceptReviewConfirmDescription')
              }}
            </p>
          </hlm-alert-dialog-header>
          <div
            data-testid="accept-review-fields"
            class="flex flex-col gap-3"
          >
            @for (row of acceptReviewRows(); track row.field) {
              <label class="flex items-center gap-3 text-sm">
                <hlm-checkbox
                  [attr.data-field]="row.field"
                  [checked]="confirmedFields().has(row.field)"
                  (checkedChange)="toggleConfirmedField(row.field, $event)"
                />
                <span class="text-muted-foreground">{{ t(row.labelKey) }}</span>
                <span class="font-medium">{{ row.value }}</span>
              </label>
            }
          </div>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              [disabled]="!allFieldsConfirmed()"
              hlmAlertDialogAction
              (click)="runFlowAction('ACCEPT_REVIEW'); ctx.close()"
            >
              {{ t('business-partner-portal.purchase-invoice-header.AcceptReview') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
      <!-- #endregion -->
    </ng-container>
  `,
})
export default class PurchaseInvoiceHeaderDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly screenContext = inject(ScreenContextService);

  protected readonly containerClass = listContainerClass('standalone');

  // signals
  readonly mode = signal<'view' | 'edit'>('view');
  protected readonly saving = signal(false);
  protected readonly invoice = signal<BusinessPartnerPortalPurchaseInvoiceHeader | null>(null);

  readonly legalEntityOptions = signal<BusinessPartnerPortalLegalEntity[]>([]);
  readonly fiscalPositionOptions = signal<FiscalPosition[]>([]);
  readonly paymentMethodOptions = signal<BusinessPartnerPortalPaymentMethod[]>([]);

  // #region customizations
  private readonly reprocessDialog = viewChild('reprocessDialog', { read: HlmAlertDialog });
  private readonly acceptReviewDialog = viewChild('acceptReviewDialog', { read: HlmAlertDialog });
  /** The key fields the reviewer has confirmed in the open Accept review dialog. */
  protected readonly confirmedFields = signal<ReadonlySet<AcceptReviewField>>(new Set());
  protected readonly allFieldsConfirmed = computed(
    () => this.confirmedFields().size === ACCEPT_REVIEW_FIELDS.length,
  );
  /** The key fields with the value the invoice holds now, as the reviewer compares them. */
  protected readonly acceptReviewRows = computed(() => {
    const invoice = this.invoice();
    const values: Record<AcceptReviewField, string> = {
      supplierInvoiceNumber: invoice?.supplierInvoiceNumber ?? '',
      invoiceDate: formatIsoDate(invoice?.invoiceDate),
      totalAmount: formatAmount(invoice?.totalAmount),
    };

    return ACCEPT_REVIEW_FIELDS.map((field) => ({
      field,
      labelKey: `${KEY}.${field.charAt(0).toUpperCase()}${field.slice(1)}`,
      value: values[field],
    }));
  });
  /** The toolbar buttons read the keys the assistant context reads. */
  protected readonly actionLabelKeys = REVIEW_ACTION_LABEL_KEYS;
  protected readonly canModify = computed(() => isInvoiceEditable(this.invoice()));
  /** The flow action in flight: while one runs, every action button is disabled. */
  protected readonly runningAction = signal<ReviewFlowAction | null>(null);
  protected readonly flowActions = computed(() =>
    flowActionsOf(this.invoice())
      .filter(({ available }) => available)
      .map(({ action }) => ({ action, ...FLOW_ACTION_VIEW[action] })),
  );
  protected readonly issues = computed(() => this.invoice()?.issues ?? []);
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

    // The form contributes the facts and the rows: the invoice data it renders lives there.
    this.screenContext.contribute(REVIEW_SCREEN_ID, {
      status: () => reviewScreenStatus(this.invoice(), this.transloco.getActiveLang()),
      issues: () =>
        reviewScreenIssues(this.invoice(), (key, params) => this.transloco.translate(key, params)),
      actions: () =>
        reviewScreenActions(this.invoice(), this.mode(), (key, params) =>
          this.transloco.translate(key, params),
        ),
    });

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

  protected toggleConfirmedField(field: AcceptReviewField, checked: boolean): void {
    this.confirmedFields.update((current) => {
      const next = new Set(current);
      if (checked) next.add(field);
      else next.delete(field);

      return next;
    });
  }

  /**
   * Reprocess can overwrite what was read, and Accept review vouches for the key fields, so both
   * ask first; the other actions run at once.
   */
  protected onFlowAction(action: ReviewFlowAction): void {
    if (action === 'REPROCESS') {
      this.reprocessDialog()?.open();
      return;
    }
    if (action === 'ACCEPT_REVIEW') {
      this.confirmedFields.set(new Set());
      this.acceptReviewDialog()?.open();
      return;
    }
    this.runFlowAction(action);
  }

  /**
   * Runs one flow action and reads the invoice again, so the screen shows the state and issues the
   * backend left it with. A refusal is shown by GRAPHQL_ERROR_HANDLER and the invoice stays as it
   * was.
   */
  protected runFlowAction(action: ReviewFlowAction): void {
    const invoice = this.invoice();
    if (!invoice || this.runningAction() !== null) return;

    const view = FLOW_ACTION_VIEW[action];
    this.runningAction.set(action);
    runInInjectionContext(this.injector, () => view.run(invoice.id))
      .pipe(
        // The action is done: a failed or empty re-read falls back to the operation's answer
        // instead of undoing the success.
        switchMap((performed) =>
          runInInjectionContext(this.injector, () => readPurchaseInvoiceForReview(invoice.id)).pipe(
            catchError(() => of(null)),
            take(1),
            map((stored) => stored ?? performed),
          ),
        ),
        finalize(() => this.runningAction.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (current) => {
          this.invoice.set(current);
          toast.success(this.transloco.translate(view.successKey));
        },
        error: () => undefined, // shown by GRAPHQL_ERROR_HANDLER; the screen keeps the invoice
      });
  }
  // #endregion
}
