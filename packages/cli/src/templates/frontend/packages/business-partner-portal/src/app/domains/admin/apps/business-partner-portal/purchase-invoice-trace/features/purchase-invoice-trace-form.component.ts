/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type BusinessPartnerPortalPurchaseInvoiceTrace } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-purchase-invoice-trace-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="purchase-invoice-trace-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.purchase-invoice-trace.EventType') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.eventType">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="eventType"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('business-partner-portal.purchase-invoice-trace.EventType.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="RULE_ACTION">
                {{ t('business-partner-portal.purchase-invoice-trace.EventType.RULE_ACTION') }}
              </hlm-select-item>
              <hlm-select-item value="EXTRACTION_HANDLER_ERROR">
                {{
                  t(
                    'business-partner-portal.purchase-invoice-trace.EventType.EXTRACTION_HANDLER_ERROR'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="SUPPLIER_DATA_COPIED">
                {{
                  t('business-partner-portal.purchase-invoice-trace.EventType.SUPPLIER_DATA_COPIED')
                }}
              </hlm-select-item>
              <hlm-select-item value="LEGAL_ENTITY_DATA_COPIED">
                {{
                  t(
                    'business-partner-portal.purchase-invoice-trace.EventType.LEGAL_ENTITY_DATA_COPIED'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="SUPPLIER_TIN_MISMATCH">
                {{
                  t(
                    'business-partner-portal.purchase-invoice-trace.EventType.SUPPLIER_TIN_MISMATCH'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY">
                {{
                  t(
                    'business-partner-portal.purchase-invoice-trace.EventType.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="SUPPLIER_NAME_TIEBREAK">
                {{
                  t(
                    'business-partner-portal.purchase-invoice-trace.EventType.SUPPLIER_NAME_TIEBREAK'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="TAX_UNMATCHED">
                {{ t('business-partner-portal.purchase-invoice-trace.EventType.TAX_UNMATCHED') }}
              </hlm-select-item>
              <hlm-select-item value="TAX_AMBIGUOUS">
                {{ t('business-partner-portal.purchase-invoice-trace.EventType.TAX_AMBIGUOUS') }}
              </hlm-select-item>
              <hlm-select-item value="TAX_AMOUNT_MISMATCH">
                {{
                  t('business-partner-portal.purchase-invoice-trace.EventType.TAX_AMOUNT_MISMATCH')
                }}
              </hlm-select-item>
              <hlm-select-item value="TOTAL_AMOUNT_MISMATCH">
                {{
                  t(
                    'business-partner-portal.purchase-invoice-trace.EventType.TOTAL_AMOUNT_MISMATCH'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED">
                {{
                  t(
                    'business-partner-portal.purchase-invoice-trace.EventType.LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="TAX_RATE_DEDUCED">
                {{ t('business-partner-portal.purchase-invoice-trace.EventType.TAX_RATE_DEDUCED') }}
              </hlm-select-item>
              <hlm-select-item value="PDF_FORWARD_FAILED">
                {{
                  t('business-partner-portal.purchase-invoice-trace.EventType.PDF_FORWARD_FAILED')
                }}
              </hlm-select-item>
              <hlm-select-item value="EXTRACTION_STEP_TWO_RECONCILED">
                {{
                  t(
                    'business-partner-portal.purchase-invoice-trace.EventType.EXTRACTION_STEP_TWO_RECONCILED'
                  )
                }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.eventType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PurchaseInvoiceTraceFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPurchaseInvoiceTrace | null>(null);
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
  readonly save = output<BusinessPartnerPortalPurchaseInvoiceTrace>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    purchaseInvoiceHeaderId: string | null;
    eventType: string | null;
    accountId: string | null;
    detail: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      purchaseInvoiceHeaderId: init?.purchaseInvoiceHeaderId ?? null,
      eventType: init?.eventType ?? null,
      accountId: init?.accountId ?? null,
      detail: init?.detail ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.eventType);
    required(path.detail);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalPurchaseInvoiceTrace);
    });
  }
}
