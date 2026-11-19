/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.module.yaml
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
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  applyEach,
  disabled,
  form,
  FormField,
  maxLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import {
  AsyncSearchSelect,
  customFieldCaptureEntrySchema,
  CustomFieldCaptureForm,
  CustomFieldCatalogService,
  DatePicker,
  formatIsoDate,
  orderCustomFieldGroups,
  SearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
  type CustomFieldCaptureDefinition,
} from '@aurora';
import { ScreenContextService } from '@aurora/modules/screen-context';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInfo } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import {
  FiscalTaxCategoryEnum,
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import {
  catchError,
  defer,
  distinctUntilChanged,
  EMPTY,
  finalize,
  of,
  switchMap,
  timer,
} from 'rxjs';
import {
  REVIEW_SCREEN_ID,
  reviewScreenFacts,
  reviewScreenRows,
} from '../data-access/purchase-invoice-review-context.derive';
import {
  addPosition,
  buildReviewModel,
  describeDoubtOperation,
  formatAmount,
  groupReviewWarnings,
  legalEntityOptionOf,
  mergePreviewIntoView,
  movePosition,
  reconcileBreakdowns,
  removePosition,
  removeUnmatchedTax,
  selectBillingAddress,
  selectLegalEntity,
  selectSupplier,
  setPositionTaxes,
  supplierOptionOf,
  taxOptionsOf,
  toPreviewPayload,
  toSavePayload,
  viewFromModel,
  type PassThroughTaxIds,
  type PurchaseInvoiceReviewDefinitions,
  type PurchaseInvoiceReviewPreview,
  type PurchaseInvoiceReviewView,
  type ReviewSavePayload,
  type ReviewSelectOption,
  type ReviewTinVerdicts,
} from '../data-access/purchase-invoice-review.derive';
import {
  previewPurchaseInvoiceReview,
  readBillingAddressesOfSupplier,
  readPurchaseTaxCatalog,
  readSuppliersOfLegalEntity,
} from '../data-access/purchase-invoice-review.fetcher';
import { PurchaseInvoiceBreakdown } from '../ui/purchase-invoice-breakdown.component';
import {
  PurchaseInvoiceLinesGrid,
  type LineMove,
  type LineTaxesChange,
  type UnmatchedTaxRemoval,
} from '../ui/purchase-invoice-lines-grid.component';
import { PurchaseInvoiceTinVerdict } from '../ui/purchase-invoice-tin-verdict.component';

// #region customizations
/** The preview waits for the reviewer to stop typing. */
const PREVIEW_DEBOUNCE_MS = 300;

/**
 * Doubt reasons whose label key takes one of their params as suffix, because each value reads
 * differently: the `cause` for a rejected value or correction, the reason that stayed unanswered.
 */
const DOUBT_REASON_KEY_SUFFIX_PARAM: Readonly<Record<string, string>> = {
  OPERATION_INVALID: 'cause',
  LINE_TAX_CORRECTION_REJECTED: 'cause',
  REASON_UNANSWERED: 'askedReason',
};

/** The model of a form that has no invoice yet (before the route data arrives). */
const NO_INVOICE = {
  id: '',
  hasManualTaxAmounts: false,
  subtotal: 0,
  taxAmount: 0,
  totalAmount: 0,
} as BusinessPartnerPortalPurchaseInvoiceHeader;

/** The part of the `extractedData` snapshot the review shows: what the header read. */
interface ExtractedDataSnapshot {
  header?: Partial<
    Record<
      | 'supplierLegalName'
      | 'supplierTin'
      | 'supplierAddressLine1'
      | 'supplierAddressLine2'
      | 'supplierPostalCode'
      | 'supplierCity'
      | 'supplierProvince'
      | 'supplierCountryCode'
      | 'legalEntityTin',
      string | null
    >
  >;
}

const isPresent = <T>(value: T | null | undefined): value is T => value != null;

const hasText = (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value);

/**
 * The review form of a purchase invoice: ONE Signal Form for the whole invoice (header, lines, line
 * taxes, breakdown and the custom fields of the header and of every line). In read-only mode it
 * shows the invoice as text and tables; in edit mode the same form is editable at once and every
 * amount, warning and tax id verdict comes from the backend preview, never from here.
 */
// #endregion
@Component({
  selector: 'au-purchase-invoice-header-form',
  imports: [
    FormField,
    RouterLink,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmAlertImports,
    HlmCardImports,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmTooltipImports,
    NgIcon,
    DatePicker,
    SearchSelect,
    AsyncSearchSelect,
    ToOptionsPipe,
    CustomFieldCaptureForm,
    PurchaseInvoiceLinesGrid,
    PurchaseInvoiceBreakdown,
    PurchaseInvoiceTinVerdict,
  ],
  providers: [provideIcons({ lucideInfo }), provideTranslocoScope('business-partner-portal')],
  host: { class: 'block' },
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div class="flex flex-col gap-4">
        <au-purchase-invoice-tin-verdict
          [legalEntityTin]="view().legalEntityTin"
          [supplierTin]="view().supplierTin"
        />

        <!-- The review is informative: it shows what made the document doubtful and what step 2
             proposed, with the literal text it relied on, and changes nothing by itself. -->
        @for (reason of doubtReasons(); track $index) {
          <div
            data-testid="doubt-reason"
            hlmAlert
          >
            <p hlmAlertDescription>
              {{
                t(
                  'business-partner-portal.purchase-invoice-header.DoubtReason.' + reason.code,
                  reason.params
                )
              }}
            </p>
          </div>
        }
        @for (action of doubtActions(); track $index) {
          <div
            data-testid="doubt-action"
            hlmAlert
          >
            <p hlmAlertDescription>
              {{
                t('business-partner-portal.purchase-invoice-header.DoubtAction', {
                  kind: t(
                    'business-partner-portal.purchase-invoice-header.DoubtActionKind.' + action.kind
                  ),
                  field: action.field,
                  from: action.from,
                  to: action.to,
                })
              }}
            </p>
            @if (action.operation; as operation) {
              <p
                data-testid="doubt-action-operation"
                hlmAlertDescription
              >
                {{
                  operation.isPrintedFigure
                    ? t(
                        'business-partner-portal.purchase-invoice-header.DoubtActionPrintedFigure',
                        {
                          figure: operation.text,
                        }
                      )
                    : t('business-partner-portal.purchase-invoice-header.DoubtActionOperation', {
                        operation: operation.text,
                      })
                }}
              </p>
            }
            <p hlmAlertDescription>{{ action.explanation }}</p>
            @for (line of action.evidence; track $index) {
              <p
                data-testid="doubt-action-evidence"
                class="text-muted-foreground font-mono text-xs"
              >
                {{ line }}
              </p>
            }
          </div>
        }

        <!-- Keyed on the STORED invoice: picking a supplier in the selector must not hide what the
             reviewer is comparing it against. -->
        @if (!initial()?.businessPartnerId) {
          <section
            class="gap-4"
            hlmCard
          >
            <div hlmCardHeader>
              <div class="flex items-center gap-1">
                <h3 hlmCardTitle>
                  {{ t('business-partner-portal.purchase-invoice-header.DetectedData') }}
                </h3>
                <ng-template #detectedDataHelp>
                  {{ t('business-partner-portal.purchase-invoice-header.DetectedDataDescription') }}
                </ng-template>
                <span
                  data-testid="detected-data-help"
                  tabindex="0"
                  role="button"
                  class="text-muted-foreground inline-flex cursor-help"
                  [attr.aria-label]="
                    t('business-partner-portal.purchase-invoice-header.DetectedDataDescription')
                  "
                  [hlmTooltip]="detectedDataHelp"
                >
                  <ng-icon
                    name="lucideInfo"
                    class="text-[length:--spacing(3.5)]"
                  />
                </span>
              </div>
            </div>
            <div
              data-testid="detected-data"
              class="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2"
              hlmCardContent
            >
              <dl class="flex flex-col gap-1 text-sm">
                <dt class="font-medium">
                  {{ t('business-partner-portal.purchase-invoice-header.Supplier') }}
                </dt>
                <dd>{{ detectedData().supplierLegalName }}</dd>
                <dd class="text-muted-foreground">{{ detectedData().supplierTin }}</dd>
                <dd class="text-muted-foreground">{{ detectedData().supplierAddress }}</dd>
              </dl>
              <dl class="flex flex-col gap-1 text-sm">
                <dt class="font-medium">
                  {{ t('business-partner-portal.purchase-invoice-header.LegalEntityId') }}
                </dt>
                <dd class="text-muted-foreground">{{ detectedData().legalEntityTin }}</dd>
              </dl>
            </div>
          </section>
        }

        <!-- The cards keep 20px from the title text to the first text of the content: 16px of gap
             over a field, 6px over a table, whose header row adds 10px of its own. -->
        <section
          class="gap-4"
          hlmCard
        >
          <div hlmCardHeader>
            <div class="flex items-center gap-1">
              <h3 hlmCardTitle>
                {{
                  t('business-partner-portal.purchase-invoice-header.PurchaseInvoiceHeaderDetails')
                }}
              </h3>
              <ng-template #headerHelp>
                {{ t('business-partner-portal.purchase-invoice-header.ReviewHeaderDescription') }}
              </ng-template>
              <span
                data-testid="header-help"
                tabindex="0"
                role="button"
                class="text-muted-foreground inline-flex cursor-help"
                [attr.aria-label]="
                  t('business-partner-portal.purchase-invoice-header.ReviewHeaderDescription')
                "
                [hlmTooltip]="headerHelp"
              >
                <ng-icon
                  name="lucideInfo"
                  class="text-[length:--spacing(3.5)]"
                />
              </span>
            </div>
          </div>
          <div hlmCardContent>
            <div class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
              <hlm-field class="col-span-12 md:col-span-4">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.SupplierInvoiceNumber') }}
                  </label>
                  <input
                    data-testid="supplier-invoice-number-input"
                    [formField]="signalForm.supplierInvoiceNumber"
                    hlmInput
                  />
                  @for (error of signalForm.supplierInvoiceNumber().errors(); track error.kind) {
                    <hlm-field-error [validator]="error.kind">
                      {{ error | validationMessage }}
                    </hlm-field-error>
                  }
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.SupplierInvoiceNumber') }}
                  </span>
                  <p class="text-sm">{{ model().supplierInvoiceNumber }}</p>
                }
              </hlm-field>

              <hlm-field class="col-span-12 md:col-span-4">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{
                      t(
                        'business-partner-portal.purchase-invoice-header.OriginalSupplierInvoiceNumber'
                      )
                    }}
                  </label>
                  <input
                    data-testid="original-supplier-invoice-number-input"
                    [formField]="signalForm.originalSupplierInvoiceNumber"
                    hlmInput
                  />
                  @for (
                    error of signalForm.originalSupplierInvoiceNumber().errors();
                    track error.kind
                  ) {
                    <hlm-field-error [validator]="error.kind">
                      {{ error | validationMessage }}
                    </hlm-field-error>
                  }
                } @else {
                  <span hlmFieldTitle>
                    {{
                      t(
                        'business-partner-portal.purchase-invoice-header.OriginalSupplierInvoiceNumber'
                      )
                    }}
                  </span>
                  <p class="text-sm">{{ model().originalSupplierInvoiceNumber }}</p>
                }
              </hlm-field>

              <hlm-field class="col-span-12 md:col-span-4">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.LegalEntityId') }}
                  </label>
                  <au-search-select
                    data-testid="legal-entity-select"
                    [emptyMessage]="t('NoResults')"
                    [formField]="signalForm.legalEntityId"
                    [options]="legalEntitySelectOptions()"
                    [placeholder]="t('Select')"
                    inputId="legalEntityId"
                    (selected)="onLegalEntitySelected($event)"
                  />
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.LegalEntityId') }}
                  </span>
                  <p class="text-sm">{{ labels().legalEntity }}</p>
                }
              </hlm-field>

              <hlm-field class="col-span-12 md:col-span-8">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.Supplier') }}
                  </label>
                  <au-async-search-select
                    data-testid="supplier-select"
                    [emptyMessage]="t('NoResults')"
                    [formField]="signalForm.businessPartnerId"
                    [options]="supplierOptions()"
                    [placeholder]="t('Select')"
                    inputId="businessPartnerId"
                    (searchChange)="supplierSearch.set($event)"
                    (selected)="onSupplierSelected($event)"
                  />
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.Supplier') }}
                  </span>
                  <p class="text-sm">
                    @if (model().businessPartnerId; as supplierId) {
                      <a
                        class="underline"
                        [routerLink]="[
                          '/business-partner-portal/business-partner/edit',
                          supplierId,
                        ]"
                      >
                        {{ labels().supplier || supplierId }}
                      </a>
                    }
                  </p>
                }
              </hlm-field>

              <hlm-field
                data-testid="fiscal-position-field"
                class="col-span-12 md:col-span-4"
              >
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.OperationType') }}
                  </label>
                  <au-search-select
                    data-testid="fiscal-position-select"
                    [emptyMessage]="t('NoResults')"
                    [formField]="signalForm.fiscalPositionId"
                    [options]="fiscalPositionOptions() | toOptions: '{name}'"
                    [placeholder]="t('Select')"
                    inputId="fiscalPositionId"
                  />
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.OperationType') }}
                  </span>
                  <p class="text-sm">{{ labels().fiscalPosition }}</p>
                }
              </hlm-field>

              <hlm-field class="col-span-12 md:col-span-4">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.PaymentMethodId') }}
                  </label>
                  <au-search-select
                    data-testid="payment-method-select"
                    [emptyMessage]="t('NoResults')"
                    [formField]="signalForm.paymentMethodId"
                    [options]="paymentMethodOptions() | toOptions: '{name}'"
                    [placeholder]="t('Select')"
                    inputId="paymentMethodId"
                  />
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.PaymentMethodId') }}
                  </span>
                  <p class="text-sm">{{ labels().paymentMethod }}</p>
                }
              </hlm-field>

              <hlm-field class="col-span-12 md:col-span-4">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.InvoiceDate') }}
                  </label>
                  <au-date-picker
                    [formField]="signalForm.invoiceDate"
                    inputId="invoiceDate"
                  />
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.InvoiceDate') }}
                  </span>
                  <p class="text-sm">{{ dateText(model().invoiceDate) }}</p>
                }
              </hlm-field>

              <hlm-field class="col-span-12 md:col-span-4">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.RegistrationDate') }}
                  </label>
                  <au-date-picker
                    [formField]="signalForm.registrationDate"
                    inputId="registrationDate"
                  />
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.RegistrationDate') }}
                  </span>
                  <p class="text-sm">{{ dateText(model().registrationDate) }}</p>
                }
              </hlm-field>

              <hlm-field class="col-span-12 md:col-span-4">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.DueDate') }}
                  </label>
                  <au-date-picker
                    [formField]="signalForm.dueDate"
                    inputId="dueDate"
                  />
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.DueDate') }}
                  </span>
                  <p class="text-sm">{{ dateText(model().dueDate) }}</p>
                }
              </hlm-field>

              <hlm-field class="col-span-12 md:col-span-4">
                <span hlmFieldTitle>
                  {{ t('business-partner-portal.purchase-invoice-header.CurrencyCode') }}
                </span>
                <p class="text-sm">{{ initial()?.currencyCode }}</p>
              </hlm-field>

              <hlm-field class="col-span-12">
                @if (isEditing()) {
                  <label hlmFieldLabel>
                    {{ t('business-partner-portal.purchase-invoice-header.Notes') }}
                  </label>
                  <textarea
                    data-testid="notes-input"
                    [formField]="signalForm.notes"
                    hlmTextarea
                  ></textarea>
                } @else {
                  <span hlmFieldTitle>
                    {{ t('business-partner-portal.purchase-invoice-header.Notes') }}
                  </span>
                  <p class="text-sm whitespace-pre-line">{{ model().notes }}</p>
                }
              </hlm-field>
            </div>
          </div>
        </section>

        <section
          class="gap-1.5"
          hlmCard
        >
          <div hlmCardHeader>
            <div class="flex items-center gap-1">
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.purchase-invoice-header.LinesTitle') }}
              </h3>
              <ng-template #linesHelp>
                {{ t('business-partner-portal.purchase-invoice-header.LinesDescription') }}
              </ng-template>
              <span
                data-testid="lines-help"
                tabindex="0"
                role="button"
                class="text-muted-foreground inline-flex cursor-help"
                [attr.aria-label]="
                  t('business-partner-portal.purchase-invoice-header.LinesDescription')
                "
                [hlmTooltip]="linesHelp"
              >
                <ng-icon
                  name="lucideInfo"
                  class="text-[length:--spacing(3.5)]"
                />
              </span>
            </div>
          </div>
          <div hlmCardContent>
            <au-purchase-invoice-lines-grid
              [lineGroups]="lineGroups()"
              [mode]="mode()"
              [positions]="signalForm.positions"
              [taxNames]="taxNames()"
              [taxOptions]="taxOptions()"
              [view]="view()"
              (lineAdd)="onLineAdd()"
              (lineMove)="onLineMove($event)"
              (lineRemove)="onLineRemove($event)"
              (taxesChange)="onTaxesChange($event)"
              (unmatchedTaxRemove)="onUnmatchedTaxRemove($event)"
            />
          </div>
        </section>

        <section
          class="gap-1.5"
          hlmCard
        >
          <div hlmCardHeader>
            <div class="flex items-center gap-1">
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.purchase-invoice-header.BreakdownTitle') }}
              </h3>
              <ng-template #breakdownHelp>
                {{ t('business-partner-portal.purchase-invoice-header.BreakdownDescription') }}
              </ng-template>
              <span
                data-testid="breakdown-help"
                tabindex="0"
                role="button"
                class="text-muted-foreground inline-flex cursor-help"
                [attr.aria-label]="
                  t('business-partner-portal.purchase-invoice-header.BreakdownDescription')
                "
                [hlmTooltip]="breakdownHelp"
              >
                <ng-icon
                  name="lucideInfo"
                  class="text-[length:--spacing(3.5)]"
                />
              </span>
            </div>
          </div>
          <div hlmCardContent>
            <au-purchase-invoice-breakdown
              [breakdowns]="signalForm.taxBreakdowns"
              [hasManualTaxAmounts]="signalForm.hasManualTaxAmounts"
              [mode]="mode()"
              [passThroughTaxIds]="passThroughTaxIds()"
              [taxNames]="taxNames()"
              [view]="view()"
            />
          </div>
        </section>

        @if (headerGroups().length > 0) {
          <section
            class="gap-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>
                {{ t('business-partner-portal.purchase-invoice-header.CustomFieldsTitle') }}
              </h3>
            </div>
            <div hlmCardContent>
              <!-- px-2: the same indent the lines and breakdown tables give their cells. -->
              <au-custom-field-capture-form
                data-testid="header-custom-fields"
                class="px-2"
                [fields]="signalForm.customFieldValues"
                [groups]="headerGroups()"
                [showGroupHeader]="false"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export class PurchaseInvoiceHeaderFormComponent {
  // injections
  private readonly injector = inject(Injector);
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  private readonly transloco = inject(TranslocoService);
  private readonly screenContext = inject(ScreenContextService);

  // inputs
  readonly initial = input<BusinessPartnerPortalPurchaseInvoiceHeader | null>(null);
  // NOT input.required (NG0950): the form rules below read it while the form is built, before
  // Angular binds the inputs.
  readonly mode = input<'view' | 'edit'>('view');
  readonly legalEntityOptions = input<BusinessPartnerPortalLegalEntity[]>([]);
  readonly fiscalPositionOptions = input<FiscalPosition[]>([]);
  readonly paymentMethodOptions = input<BusinessPartnerPortalPaymentMethod[]>([]);

  // outputs
  readonly save = output<ReviewSavePayload>();

  // custom fields of the header and of every line
  private readonly headerCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalPurchaseInvoiceHeader'),
    { initialValue: { groups: [] } },
  );
  private readonly lineCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalPurchaseInvoicePosition'),
    { initialValue: { groups: [] } },
  );
  protected readonly headerGroups = computed(() =>
    orderCustomFieldGroups(this.headerCatalog().groups),
  );
  protected readonly lineGroups = computed(() => orderCustomFieldGroups(this.lineCatalog().groups));
  private readonly definitions = computed<PurchaseInvoiceReviewDefinitions>(() => ({
    header: this.headerGroups().flatMap((group) => group.definitions),
    line: this.lineGroups().flatMap((group) => group.definitions),
  }));
  private readonly headerDefinitionsById = computed(() =>
    byDefinitionId(this.definitions().header),
  );
  private readonly lineDefinitionsById = computed(() => byDefinitionId(this.definitions().line));
  /* An ENCRYPTED value is never re-seeded, so a required one counts as answered when a row exists. */
  private readonly headerPersistedIds = computed(
    () =>
      new Set(
        (this.initial()?.customFieldValues ?? [])
          .filter(isPresent)
          .map(({ definitionId }) => definitionId),
      ),
  );
  private readonly linePersistedIds = computed(
    () =>
      new Set(
        (this.initial()?.positions ?? [])
          .filter(isPresent)
          .flatMap(({ customFieldValues }) => customFieldValues ?? [])
          .filter(isPresent)
          .map(({ definitionId }) => definitionId),
      ),
  );

  // form
  private readonly seed = computed(() =>
    buildReviewModel(this.initial() ?? NO_INVOICE, this.definitions()),
  );
  protected readonly model = linkedSignal(() => this.seed());
  readonly signalForm = form(this.model, (path) => {
    disabled(path, () => this.mode() !== 'edit');
    maxLength(path.supplierInvoiceNumber, 64);
    maxLength(path.originalSupplierInvoiceNumber, 64);
    applyEach(
      path.customFieldValues,
      customFieldCaptureEntrySchema(this.headerDefinitionsById, this.headerPersistedIds),
    );
    applyEach(path.positions, (position) => {
      required(position.description);
      maxLength(position.description, 510);
      validate(position.positionTotal, ({ value }) =>
        hasText(value()) ? null : { kind: 'required' },
      );
      applyEach(
        position.customFieldValues,
        customFieldCaptureEntrySchema(this.lineDefinitionsById, this.linePersistedIds),
      );
    });
    applyEach(path.taxBreakdowns, (row) => {
      validate(row.amount, ({ value }) =>
        value() === null || hasText(value()) ? null : { kind: 'required' },
      );
    });
  });

  // signals
  protected readonly isEditing = computed(() => this.mode() === 'edit');
  protected readonly legalEntitySelectOptions = computed(() =>
    this.legalEntityOptions().map(legalEntityOptionOf),
  );
  protected readonly supplierSearch = signal('');

  protected readonly labels = computed(() => {
    const { legalEntityId, fiscalPositionId, paymentMethodId } = this.model();

    return {
      legalEntity:
        this.legalEntitySelectOptions().find(({ value }) => value === legalEntityId)?.label ?? '',
      fiscalPosition:
        this.fiscalPositionOptions().find(({ id }) => id === fiscalPositionId)?.name ?? '',
      paymentMethod:
        this.paymentMethodOptions().find(({ id }) => id === paymentMethodId)?.name ?? '',
      supplier: this.selectedSupplier()?.label ?? '',
    };
  });
  /** What the document read, from the extraction snapshot: never from the columns the review edits. */
  protected readonly detectedData = computed(() => {
    const header = (this.initial()?.extractedData as ExtractedDataSnapshot | null | undefined)
      ?.header;

    return {
      supplierLegalName: header?.supplierLegalName ?? '',
      supplierTin: header?.supplierTin ?? '',
      supplierAddress: [
        header?.supplierAddressLine1,
        header?.supplierAddressLine2,
        header?.supplierPostalCode,
        header?.supplierCity,
        header?.supplierProvince,
        header?.supplierCountryCode,
      ]
        .filter((part) => part)
        .join(', '),
      legalEntityTin: header?.legalEntityTin ?? '',
    };
  });
  /** Each reason the document is doubtful, from the live preview: the code and its figures. */
  protected readonly doubtReasons = computed(() =>
    this.view()
      .warnings.invoice.filter(({ code }) => code === 'DOUBT_REASON')
      .map(({ detail }) => {
        const { reason, operands, ...figures } = (detail ?? {}) as Record<string, unknown> & {
          reason?: string;
          operands?: string[];
        };
        const listed = operands ?? [];
        const suffixParam = DOUBT_REASON_KEY_SUFFIX_PARAM[reason ?? ''];

        return {
          // These reasons read differently by one of their params: its own key per case.
          code: suffixParam ? `${reason}_${String(figures[suffixParam])}` : (reason ?? ''),
          params: {
            ...figures,
            operands: listed.join(', '),
            operation:
              describeDoubtOperation(
                String(figures['operator'] ?? ''),
                listed,
                Number(figures['result']),
              ).text || listed.join(', '),
            ...(typeof figures['value'] === 'number'
              ? { value: formatAmount(figures['value']) }
              : {}),
          },
        };
      }),
  );
  /**
   * Each correction step 2 proposed, from the live preview, with its operation and the text that
   * backs it.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-073
   */
  protected readonly doubtActions = computed(() =>
    this.view()
      .warnings.invoice.filter(({ code }) => code === 'DOUBT_ACTION')
      .map(({ detail }) => {
        const action = (detail ?? {}) as Partial<{
          field: string;
          kind: string;
          from: string;
          to: string;
          evidence: string[];
          explanation: string;
          operator: string;
          operands: string[];
          result: number;
        }>;
        const operation = describeDoubtOperation(
          action.operator ?? '',
          action.operands ?? [],
          action.result ?? 0,
        );

        return {
          field: action.field ?? '',
          kind: action.kind ?? '',
          from: action.from ?? '',
          to: action.to ?? '',
          evidence: action.evidence ?? [],
          explanation: action.explanation ?? '',
          operation: operation.text ? operation : null,
        };
      }),
  );

  // suppliers: only the ones assigned to the legal entity, plus the current one wherever it is
  private readonly storedSupplier = computed<ReviewSelectOption | null>(() => {
    const supplier = this.initial()?.businessPartner;

    return supplier ? supplierOptionOf(supplier) : null;
  });
  private readonly selectedSupplier = linkedSignal(() => this.storedSupplier());
  private readonly supplierQuery = computed(
    () => ({
      legalEntityId: this.model().legalEntityId,
      search: this.supplierSearch(),
      editing: this.isEditing(),
    }),
    {
      equal: (a, b) =>
        a.legalEntityId === b.legalEntityId && a.search === b.search && a.editing === b.editing,
    },
  );
  private readonly fetchedSuppliers = toSignal(
    toObservable(this.supplierQuery).pipe(
      switchMap(({ legalEntityId, search, editing }) =>
        legalEntityId && editing
          ? runInInjectionContext(this.injector, () =>
              readSuppliersOfLegalEntity(legalEntityId, search),
            ).pipe(catchError(() => of([])))
          : of([]),
      ),
    ),
    { initialValue: [] },
  );
  protected readonly supplierOptions = computed<ReviewSelectOption[]>(() => {
    const options = [this.selectedSupplier(), ...this.fetchedSuppliers().map(supplierOptionOf)];
    const seen = new Set<string>();

    return options.filter(isPresent).filter(({ value }) => !seen.has(value) && !!seen.add(value));
  });

  // taxes: the purchase catalog of the country of the billing address of the selected supplier
  // (the same address the backend matches the invoice taxes against); none without a supplier.
  private readonly supplierBillingAddresses = toSignal(
    toObservable(computed(() => this.model().businessPartnerId)).pipe(
      switchMap((supplierId) =>
        supplierId
          ? runInInjectionContext(this.injector, () =>
              readBillingAddressesOfSupplier(supplierId),
            ).pipe(catchError(() => of([])))
          : of([]),
      ),
    ),
    { initialValue: [] },
  );
  private readonly countryId = computed(
    () => selectBillingAddress(this.supplierBillingAddresses())?.countryId ?? null,
  );
  private readonly taxCatalog = toSignal(
    toObservable(this.countryId).pipe(
      switchMap((countryId) =>
        countryId
          ? runInInjectionContext(this.injector, () => readPurchaseTaxCatalog(countryId)).pipe(
              catchError(() => of([])),
            )
          : of([]),
      ),
    ),
    { initialValue: [] },
  );
  /** The short catalog name of each tax (the code carries a long country prefix). */
  protected readonly taxNames = computed(() =>
    Object.fromEntries(this.taxCatalog().map(({ id, name }) => [id, name])),
  );
  /** Catalog taxes whose breakdown row is always its base: a typed amount would be ignored. */
  protected readonly passThroughTaxIds = computed<PassThroughTaxIds>(
    () =>
      new Set(
        this.taxCatalog()
          .filter(({ category }) => category === FiscalTaxCategoryEnum.PASS_THROUGH)
          .map(({ id }) => id),
      ),
  );
  protected readonly taxOptions = computed(() => taxOptionsOf(this.taxCatalog()));

  // preview: a read-only operation, asked in BOTH modes. In read-only it gives the live tax id
  // verdicts; while editing it also gives every amount and warning. Nothing here computes an amount.
  private readonly previewRequest = computed(() => ({
    initial: this.initial(),
    mode: this.mode(),
    payload: toPreviewPayload(this.model(), this.passThroughTaxIds()),
  }));
  private readonly previewResult = linkedSignal<
    { initial: unknown; mode: 'view' | 'edit' },
    PurchaseInvoiceReviewPreview | null
  >({ source: () => ({ initial: this.initial(), mode: this.mode() }), computation: () => null });
  /** The verdicts of the last preview, in either mode; they never come from the trace history. */
  private readonly liveVerdicts = linkedSignal<unknown, ReviewTinVerdicts>({
    source: () => this.initial(),
    computation: () => ({ supplierTin: null, legalEntityTin: null }),
  });
  protected readonly previewLoading = signal(false);
  protected readonly view = computed<PurchaseInvoiceReviewView>(() => {
    const preview = this.previewResult();

    return this.isEditing() && preview
      ? mergePreviewIntoView(this.model(), preview)
      : viewFromModel(
          this.model(),
          this.liveVerdicts(),
          preview ? groupReviewWarnings(preview.warnings) : undefined,
        );
  });

  constructor() {
    // A new invoice, a new mode or a new payload asks again, once the reviewer stops typing.
    toObservable(this.previewRequest)
      .pipe(
        distinctUntilChanged(
          (a, b) =>
            a.initial === b.initial &&
            a.mode === b.mode &&
            JSON.stringify(a.payload) === JSON.stringify(b.payload),
        ),
        switchMap(({ payload }) =>
          timer(PREVIEW_DEBOUNCE_MS).pipe(
            switchMap(() =>
              defer(() => {
                this.previewLoading.set(true);

                return runInInjectionContext(this.injector, () =>
                  previewPurchaseInvoiceReview(payload),
                ).pipe(
                  catchError(() => EMPTY),
                  finalize(() => this.previewLoading.set(false)),
                );
              }),
            ),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((preview) => {
        this.previewResult.set(preview);
        this.liveVerdicts.set({
          supplierTin: preview.supplierTin,
          legalEntityTin: preview.legalEntityTin,
        });
        if (this.isEditing()) {
          this.model.update((current) =>
            reconcileBreakdowns(current, preview, this.passThroughTaxIds()),
          );
        }
      });

    // The detail contributes status, issues and actions: the invoice and the mode live there.
    const translate = (key: string, params?: Record<string, unknown>) =>
      this.transloco.translate(key, params);
    this.screenContext.contribute(REVIEW_SCREEN_ID, {
      facts: () =>
        reviewScreenFacts(
          {
            invoice: this.initial(),
            model: this.model(),
            labels: this.labels(),
            view: this.view(),
            doubtReasons: this.doubtReasons(),
          },
          this.transloco.getActiveLang(),
          translate,
        ),
      rows: () =>
        reviewScreenRows(
          { positions: this.model().positions, view: this.view(), taxNames: this.taxNames() },
          translate,
        ),
    });
  }

  // #region customizations
  /** Validates the whole form and, when it is valid, emits the payload of the save operation. */
  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(toSavePayload(this.model(), this.definitions(), this.passThroughTaxIds()));
    });
  }

  /** Drops every unsaved change: the loaded values come back, with no selector flag. */
  reset(): void {
    this.signalForm().reset(this.seed());
    this.selectedSupplier.set(this.storedSupplier());
  }

  protected dateText = formatIsoDate;

  protected onLegalEntitySelected(legalEntityId: string | null): void {
    this.model.update((current) => selectLegalEntity(current, legalEntityId));
  }

  protected onSupplierSelected(businessPartnerId: string | null): void {
    this.model.update((current) => selectSupplier(current, businessPartnerId));
    this.selectedSupplier.set(
      this.supplierOptions().find(({ value }) => value === businessPartnerId) ?? null,
    );
  }

  protected onLineAdd(): void {
    this.model.update((current) => addPosition(current, crypto.randomUUID(), this.definitions()));
  }

  protected onLineRemove(positionId: string): void {
    this.model.update((current) => removePosition(current, positionId));
  }

  protected onLineMove({ previousIndex, currentIndex }: LineMove): void {
    this.model.update((current) => movePosition(current, previousIndex, currentIndex));
  }

  protected onTaxesChange({ positionId, taxIds }: LineTaxesChange): void {
    const catalog = this.taxCatalog().map(({ id, name, percentage }) => ({ id, name, percentage }));

    this.model.update((current) => ({
      ...current,
      positions: current.positions.map((position) =>
        position.id === positionId
          ? setPositionTaxes(position, taxIds, catalog, () => crypto.randomUUID())
          : position,
      ),
    }));
  }

  protected onUnmatchedTaxRemove({ positionId, taxRowId }: UnmatchedTaxRemoval): void {
    this.model.update((current) => ({
      ...current,
      positions: current.positions.map((position) =>
        position.id === positionId ? removeUnmatchedTax(position, taxRowId) : position,
      ),
    }));
  }
  // #endregion
}

function byDefinitionId(
  definitions: ReadonlyArray<CustomFieldCaptureDefinition>,
): ReadonlyMap<string, CustomFieldCaptureDefinition> {
  return new Map(definitions.map((definition) => [definition.definitionId, definition]));
}
