/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import {
  type BusinessPartnerPortalLegalEntityContact,
  type CommonLang,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-legal-entity-contact-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="legal-entity-contact-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity-contact.Name') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="name"
            aria-required="true"
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity-contact.Email') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="email"
            aria-required="true"
            [formField]="signalForm.email"
            hlmInput
          />
          @for (error of signalForm.email().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity-contact.LangId') }}
          </label>
          <hlm-select
            [formField]="signalForm.langId"
            [itemToString]="langItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="langId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of langOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.langId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity-contact.NotificationTypes') }}
          </label>
          <hlm-select-multiple [formField]="signalForm.notificationTypes">
            <hlm-select-trigger
              class="w-full"
              buttonId="notificationTypes"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValues
                let-values
              >
                <hlm-select-values-content>
                  <span class="truncate">
                    {{
                      t(
                        'business-partner-portal.legal-entity-contact.NotificationTypes.' +
                          values[0]
                      )
                    }}
                  </span>
                  @if (values.length > 1) {
                    <span class="shrink-0">(+{{ values.length - 1 }})</span>
                  }
                </hlm-select-values-content>
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="DUPLICATE_INVOICE">
                {{
                  t(
                    'business-partner-portal.legal-entity-contact.NotificationTypes.DUPLICATE_INVOICE'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="BLOCKED_WITHOUT_SUPPLIER">
                {{
                  t(
                    'business-partner-portal.legal-entity-contact.NotificationTypes.BLOCKED_WITHOUT_SUPPLIER'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="INVOICE_IN_REVIEW">
                {{
                  t(
                    'business-partner-portal.legal-entity-contact.NotificationTypes.INVOICE_IN_REVIEW'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="SAP_SEND_ERROR">
                {{
                  t('business-partner-portal.legal-entity-contact.NotificationTypes.SAP_SEND_ERROR')
                }}
              </hlm-select-item>
              <hlm-select-item value="HOLD_RELEASED">
                {{
                  t('business-partner-portal.legal-entity-contact.NotificationTypes.HOLD_RELEASED')
                }}
              </hlm-select-item>
              <hlm-select-item value="INCOMPLETE_LEGAL_ENTITY_CONFIGURATION">
                {{
                  t(
                    'business-partner-portal.legal-entity-contact.NotificationTypes.INCOMPLETE_LEGAL_ENTITY_CONFIGURATION'
                  )
                }}
              </hlm-select-item>
              <hlm-select-item value="SUPPLIER_TIN_MISMATCH">
                {{
                  t(
                    'business-partner-portal.legal-entity-contact.NotificationTypes.SUPPLIER_TIN_MISMATCH'
                  )
                }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select-multiple>
          @for (error of signalForm.notificationTypes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-4">
          <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
               reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
               it via closest(label). A static 'for' would WIN over that binding and could
               then disagree with the id the switch really renders. -->
          <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
               when a checkable control inside it is on. Spartan means that as a card
               affordance; a switch row does not want it. Neutralized here instead of in
               the vendored directive, so a Spartan update cannot silently bring it back. -->
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('business-partner-portal.legal-entity-contact.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class LegalEntityContactFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalLegalEntityContact | null>(null);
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
  readonly save = output<BusinessPartnerPortalLegalEntityContact>();
  readonly cancel = output<void>();
  readonly langOptions = input<CommonLang[]>([]);

  protected readonly langItemToString = itemLabelOf(this.langOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    legalEntityId: string | null;
    name: string;
    email: string;
    langId: string | null;
    notificationTypes: string[];
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      legalEntityId: init?.legalEntityId ?? null,
      name: init?.name ?? '',
      email: init?.email ?? '',
      langId: init?.langId ?? null,
      notificationTypes: init?.notificationTypes ?? [],
      isActive: init?.isActive ?? true,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    required(path.email);
    maxLength(path.email, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalLegalEntityContact);
    });
  }
}
