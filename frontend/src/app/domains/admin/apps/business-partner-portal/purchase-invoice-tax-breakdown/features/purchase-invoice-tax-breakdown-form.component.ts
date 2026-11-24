/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, submit } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  type BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
  type FiscalTax,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-purchase-invoice-tax-breakdown-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="purchase-invoice-tax-breakdown-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-tax-breakdown.TaxId') }}
          </label>
          <hlm-select
            [formField]="signalForm.taxId"
            [itemToString]="taxItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="taxId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of taxOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.taxId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-tax-breakdown.Label') }}
          </label>
          <input
            id="label"
            [formField]="signalForm.label"
            hlmInput
          />
          @for (error of signalForm.label().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-tax-breakdown.Percentage') }}
          </label>
          <input
            id="percentage"
            type="number"
            [formField]="signalForm.percentage"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.percentage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-tax-breakdown.Base') }}
          </label>
          <input
            id="base"
            type="number"
            [formField]="signalForm.base"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.base().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-tax-breakdown.Amount') }}
          </label>
          <input
            id="amount"
            type="number"
            [formField]="signalForm.amount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.amount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PurchaseInvoiceTaxBreakdownFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown | null>(null);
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
  readonly save = output<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>();
  readonly cancel = output<void>();
  readonly taxOptions = input<FiscalTax[]>([]);

  protected readonly taxItemToString = itemLabelOf(this.taxOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    purchaseInvoiceHeaderId: string | null;
    taxId: string | null;
    label: string;
    percentage: number | null;
    base: number | null;
    amount: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      purchaseInvoiceHeaderId: init?.purchaseInvoiceHeaderId ?? null,
      taxId: init?.taxId ?? null,
      label: init?.label ?? '',
      percentage: init?.percentage ?? null,
      base: init?.base ?? null,
      amount: init?.amount ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.label, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalPurchaseInvoiceTaxBreakdown);
    });
  }
}
