/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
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
    HlmLabelImports,
    HlmTextareaImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="purchase-invoice-position-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="positionNumber"
          >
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
          <label
            hlmLabel
            for="description"
          >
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
          <label
            hlmLabel
            for="productCode"
          >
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
          <label
            hlmLabel
            for="quantity"
          >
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
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.quantity().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="unitPrice"
          >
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
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.unitPrice().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="discountPercent"
          >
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
          <label
            hlmLabel
            for="discountAmount"
          >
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
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.discountAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="taxPercent"
          >
            {{ t('business-partner-portal.purchase-invoice-position.TaxPercent') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="taxPercent"
            aria-required="true"
            type="number"
            [formField]="signalForm.taxPercent"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.taxPercent().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="taxAmount"
          >
            {{ t('business-partner-portal.purchase-invoice-position.TaxAmount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="taxAmount"
            aria-required="true"
            type="number"
            [formField]="signalForm.taxAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.taxAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="subtotal"
          >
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
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.subtotal().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="positionTotal"
          >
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
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.positionTotal().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="expenseCategory"
          >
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
          <label
            hlmLabel
            for="notes"
          >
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
      </form>
    </ng-container>
  `,
})
export class PurchaseInvoicePositionFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPurchaseInvoicePosition | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BusinessPartnerPortalPurchaseInvoicePosition>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    purchaseInvoiceHeaderId: string | null;
    positionNumber: number | null;
    description: string;
    productCode: string;
    quantity: number | null;
    unitPrice: number | null;
    discountPercent: number | null;
    discountAmount: number | null;
    taxPercent: number | null;
    taxAmount: number | null;
    subtotal: number | null;
    positionTotal: number | null;
    expenseCategory: string;
    notes: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      purchaseInvoiceHeaderId: init?.purchaseInvoiceHeaderId ?? null,
      positionNumber: init?.positionNumber ?? null,
      description: init?.description ?? '',
      productCode: init?.productCode ?? '',
      quantity: init?.quantity ?? null,
      unitPrice: init?.unitPrice ?? null,
      discountPercent: init?.discountPercent ?? null,
      discountAmount: init?.discountAmount ?? null,
      taxPercent: init?.taxPercent ?? null,
      taxAmount: init?.taxAmount ?? null,
      subtotal: init?.subtotal ?? null,
      positionTotal: init?.positionTotal ?? null,
      expenseCategory: init?.expenseCategory ?? '',
      notes: init?.notes ?? '',
    };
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
    required(path.taxPercent);
    required(path.taxAmount);
    required(path.subtotal);
    required(path.positionTotal);
    maxLength(path.expenseCategory, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalPurchaseInvoicePosition);
    });
  }
}
