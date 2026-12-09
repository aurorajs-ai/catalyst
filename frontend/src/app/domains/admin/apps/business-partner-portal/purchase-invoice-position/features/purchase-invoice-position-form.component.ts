/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { applyEach, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  buildCustomFieldCaptureModel,
  buildCustomFieldSubmission,
  customFieldCaptureEntrySchema,
  CustomFieldCaptureForm,
  CustomFieldCatalogService,
  customFieldGroupHasErrors,
  mergeCustomFieldCaptureModel,
  orderCustomFieldGroups,
  ValidationMessagePipe,
  type CustomFieldCaptureValue,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type BusinessPartnerPortalPurchaseInvoicePosition } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-purchase-invoice-position-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmTabsImports,
    HlmCardImports,
    NgTemplateOutlet,
    CustomFieldCaptureForm,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <ng-template #staticFields>
        <div class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.PositionNumber') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="positionNumber"
              aria-required="true"
              type="number"
              [formField]="signalForm.positionNumber"
              step="1"
              hlmInput
            />
            @for (error of signalForm.positionNumber().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-12">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.Description') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="description"
              aria-required="true"
              [formField]="signalForm.description"
              hlmInput
            />
            @for (error of signalForm.description().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.ProductCode') }}
            </label>
            <input
              id="productCode"
              [formField]="signalForm.productCode"
              hlmInput
            />
            @for (error of signalForm.productCode().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.Quantity') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="quantity"
              aria-required="true"
              type="number"
              [formField]="signalForm.quantity"
              step="0.0001"
              hlmInput
            />
            @for (error of signalForm.quantity().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.UnitPrice') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="unitPrice"
              aria-required="true"
              type="number"
              [formField]="signalForm.unitPrice"
              step="0.0001"
              hlmInput
            />
            @for (error of signalForm.unitPrice().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.DiscountPercent') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="discountPercent"
              aria-required="true"
              type="number"
              [formField]="signalForm.discountPercent"
              step="0.01"
              hlmInput
            />
            @for (error of signalForm.discountPercent().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.DiscountAmount') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="discountAmount"
              aria-required="true"
              type="number"
              [formField]="signalForm.discountAmount"
              step="0.0001"
              hlmInput
            />
            @for (error of signalForm.discountAmount().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.Subtotal') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="subtotal"
              aria-required="true"
              type="number"
              [formField]="signalForm.subtotal"
              step="0.0001"
              hlmInput
            />
            @for (error of signalForm.subtotal().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-4">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.PositionTotal') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <input
              id="positionTotal"
              aria-required="true"
              type="number"
              [formField]="signalForm.positionTotal"
              step="0.0001"
              hlmInput
            />
            @for (error of signalForm.positionTotal().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-12">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.ExpenseCategory') }}
            </label>
            <input
              id="expenseCategory"
              [formField]="signalForm.expenseCategory"
              hlmInput
            />
            @for (error of signalForm.expenseCategory().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <hlm-field class="col-span-12 md:col-span-12">
            <label hlmFieldLabel>
              {{ t('business-partner-portal.purchase-invoice-position.Notes') }}
            </label>
            <textarea
              id="notes"
              [formField]="signalForm.notes"
              hlmTextarea
            ></textarea>
            @for (error of signalForm.notes().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        </div>
      </ng-template>
      <form
        id="purchase-invoice-position-form"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        @if (customFieldTabGroups().length > 0) {
          <div
            [tab]="activeTab()"
            hlmTabs
            (tabActivated)="activeTab.set($event)"
          >
            <hlm-tabs-list class="w-full">
              <button
                type="button"
                hlmTabsTrigger="main"
              >
                {{ t('business-partner-portal.purchase-invoice-position.PurchaseInvoicePosition') }}
                @if (mainHasErrors()) {
                  <span class="text-destructive ml-1">!</span>
                }
              </button>
              @for (group of customFieldTabGroups(); track group.groupId) {
                <button
                  type="button"
                  [hlmTabsTrigger]="group.groupId"
                >
                  @if (group.icon) {
                    <img
                      alt=""
                      class="mr-1 inline-block size-4 align-text-bottom"
                      [src]="group.icon"
                    />
                  }
                  {{ group.label }}
                  @if (customFieldGroupTabIdsWithErrors().has(group.groupId)) {
                    <span class="text-destructive ml-1">!</span>
                  }
                </button>
              }
            </hlm-tabs-list>
            <div hlmTabsContent="main">
              <section hlmCard>
                <div hlmCardHeader>
                  <h3 hlmCardTitle>
                    {{
                      t(
                        'business-partner-portal.purchase-invoice-position.PurchaseInvoicePositionDetails'
                      )
                    }}
                  </h3>
                  <p hlmCardDescription>
                    {{
                      t(
                        'business-partner-portal.purchase-invoice-position.PurchaseInvoicePositionDetailsDescription'
                      )
                    }}
                  </p>
                </div>
                <div hlmCardContent>
                  <ng-container *ngTemplateOutlet="staticFields" />
                  <au-custom-field-capture-form
                    [fields]="signalForm.customFieldValues"
                    [groups]="customFieldSectionGroups()"
                  />
                </div>
              </section>
            </div>
            @for (group of customFieldTabGroups(); track group.groupId) {
              <div [hlmTabsContent]="group.groupId">
                <section hlmCard>
                  <div hlmCardHeader>
                    <h3
                      class="flex items-center gap-2"
                      hlmCardTitle
                    >
                      @if (group.icon) {
                        <img
                          alt=""
                          class="size-4"
                          [src]="group.icon"
                        />
                      }
                      {{ group.label }}
                    </h3>
                  </div>
                  <div hlmCardContent>
                    <au-custom-field-capture-form
                      [fields]="signalForm.customFieldValues"
                      [groups]="[group]"
                      [showGroupHeader]="false"
                    />
                  </div>
                </section>
              </div>
            }
          </div>
        } @else {
          <section hlmCard>
            <div hlmCardHeader>
              <h3 hlmCardTitle>
                {{
                  t(
                    'business-partner-portal.purchase-invoice-position.PurchaseInvoicePositionDetails'
                  )
                }}
              </h3>
              <p hlmCardDescription>
                {{
                  t(
                    'business-partner-portal.purchase-invoice-position.PurchaseInvoicePositionDetailsDescription'
                  )
                }}
              </p>
            </div>
            <div hlmCardContent>
              <ng-container *ngTemplateOutlet="staticFields" />
              <au-custom-field-capture-form
                [fields]="signalForm.customFieldValues"
                [groups]="customFieldSectionGroups()"
              />
            </div>
          </section>
        }
      </form>
    </ng-container>
  `,
})
export class PurchaseInvoicePositionFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPurchaseInvoicePosition | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();

  // outputs
  readonly save = output<BusinessPartnerPortalPurchaseInvoicePosition>();
  readonly cancel = output<void>();

  // custom fields (migrate-custom-field-capture-to-signal-forms, D1-D4)
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalPurchaseInvoicePosition'),
    {
      initialValue: { groups: [] },
    },
  );
  protected readonly customFieldGroups = computed(() =>
    orderCustomFieldGroups(this.customFieldCatalog().groups),
  );
  // The GraphQL-codegen'd read type for the nullable-list relation
  // (`[<Aggregate>CustomFieldValue]`) is `Maybe<T>[]` — individual elements
  // may be null, not only the list itself — the value must be filtered
  // before it feeds `buildCustomFieldCaptureModel`.
  protected readonly customFieldValuesInitial = computed(() =>
    (this.initial()?.customFieldValues ?? []).filter(
      (value): value is NonNullable<typeof value> => value != null,
    ),
  );
  /* add-encrypted-custom-field-type, design.md D6: the persisted rows still arrive for an
     ENCRYPTED definition (only the value column is masked) — a required ENCRYPTED with an
     already-persisted row counts as answered without re-typing it. */
  protected readonly customFieldPersistedDefinitionIds = computed(
    () => new Set(this.customFieldValuesInitial().map((value) => value.definitionId)),
  );
  /* D1: the entry schema (applyEach, below) and D3's buildCustomFieldSubmission
     both read the current catalog off signals — a late-arriving or changed
     catalog re-evaluates without rebuilding the form (AC#2). */
  private readonly customFieldDefinitions = computed(() =>
    this.customFieldGroups().flatMap((group) => group.definitions),
  );
  private readonly customFieldDefinitionsById = computed(
    () =>
      new Map(
        this.customFieldDefinitions().map((definition) => [definition.definitionId, definition]),
      ),
  );
  /* D4: the value every `customFieldValues` field is seeded FROM for the
     current catalog. Feeds both the model seed (below) and D3's
     "differs from seed" comparison in buildCustomFieldSubmission. */
  private readonly customFieldSeed = computed(() =>
    buildCustomFieldCaptureModel(this.customFieldDefinitions(), this.customFieldValuesInitial()),
  );

  // form
  protected readonly model = linkedSignal<
    {
      initial: BusinessPartnerPortalPurchaseInvoicePosition | null;
      customFieldSeed: Record<string, CustomFieldCaptureValue>;
    },
    {
      id: string | null;
      purchaseInvoiceHeaderId: string | null;
      positionNumber: number | null;
      description: string;
      productCode: string;
      quantity: number | null;
      unitPrice: number | null;
      discountPercent: number | null;
      discountAmount: number | null;
      subtotal: number | null;
      positionTotal: number | null;
      expenseCategory: string;
      notes: string;
      customFieldValues: Record<string, CustomFieldCaptureValue>;
    }
  >({
    source: () => ({
      initial: this.initial(),
      customFieldSeed: this.customFieldSeed(),
    }),
    computation: (source, previous) => {
      if (previous && previous.source.initial === source.initial) {
        return {
          ...previous.value,
          customFieldValues: mergeCustomFieldCaptureModel(
            previous.value.customFieldValues,
            source.customFieldSeed,
          ),
        };
      }
      const init = source.initial;
      return {
        id: init?.id ?? null,
        purchaseInvoiceHeaderId: init?.purchaseInvoiceHeaderId ?? null,
        positionNumber: init?.positionNumber ?? null,
        description: init?.description ?? '',
        productCode: init?.productCode ?? '',
        quantity: init?.quantity ?? 1,
        unitPrice: init?.unitPrice ?? 0,
        discountPercent: init?.discountPercent ?? 0,
        discountAmount: init?.discountAmount ?? 0,
        subtotal: init?.subtotal ?? 0,
        positionTotal: init?.positionTotal ?? 0,
        expenseCategory: init?.expenseCategory ?? '',
        notes: init?.notes ?? '',
        customFieldValues: source.customFieldSeed,
      };
    },
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.positionNumber);
    required(path.description);
    maxLength(path.description, 510);
    maxLength(path.productCode, 64);
    required(path.quantity);
    required(path.unitPrice);
    required(path.discountPercent);
    required(path.discountAmount);
    required(path.subtotal);
    required(path.positionTotal);
    maxLength(path.expenseCategory, 128);
    applyEach(
      path.customFieldValues,
      customFieldCaptureEntrySchema(
        this.customFieldDefinitionsById,
        this.customFieldPersistedDefinitionIds,
      ),
    );
  });

  readonly activeTab = signal<string>('main');

  /* Custom-field groups split into "section" groups (rendered under the
     static fields — inside this form's first tab panel when it declares its
     own tabs, or the "main" panel otherwise) and "tab" groups (each rendered
     in its own panel). */
  protected readonly customFieldSectionGroups = computed(() =>
    this.customFieldGroups().filter((group) => !group.isTab),
  );
  protected readonly customFieldTabGroups = computed(() =>
    this.customFieldGroups().filter((group) => group.isTab === true),
  );
  protected readonly customFieldGroupTabIdsWithErrors = computed(() => {
    const withErrors = this.customFieldTabGroups().filter((group) =>
      customFieldGroupHasErrors(group, this.signalForm.customFieldValues),
    );
    return new Set(withErrors.map((group) => group.groupId));
  });
  /* design D3: with no YAML tabs, every emitted field belongs to the
     synthetic "main" tab. */
  protected readonly mainHasErrors = computed<boolean>(() => {
    const states = [
      this.signalForm.positionNumber(),
      this.signalForm.description(),
      this.signalForm.productCode(),
      this.signalForm.quantity(),
      this.signalForm.unitPrice(),
      this.signalForm.discountPercent(),
      this.signalForm.discountAmount(),
      this.signalForm.subtotal(),
      this.signalForm.positionTotal(),
      this.signalForm.expenseCategory(),
      this.signalForm.notes(),
    ];
    return (
      states.some((s) => s.invalid() && s.touched()) ||
      this.customFieldSectionGroups().some((group) =>
        customFieldGroupHasErrors(group, this.signalForm.customFieldValues),
      )
    );
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { customFieldValues, ...modelRest } = this.model();
      this.save.emit({
        ...modelRest,
        customFieldValues: buildCustomFieldSubmission(
          this.customFieldDefinitions(),
          customFieldValues,
          this.customFieldSeed(),
        ),
      } as unknown as BusinessPartnerPortalPurchaseInvoicePosition);
    });
    const firstErroredTab = this.findFirstTabWithErrors();
    if (firstErroredTab !== null) this.activeTab.set(firstErroredTab);
  }

  private findFirstTabWithErrors(): string | null {
    const tabs: Array<[string, () => boolean]> = [['main', () => this.mainHasErrors()]];
    for (const group of this.customFieldTabGroups()) {
      tabs.push([group.groupId, () => this.customFieldGroupTabIdsWithErrors().has(group.groupId)]);
    }
    return tabs.find(([, has]) => has())?.[0] ?? null;
  }
}
