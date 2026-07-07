/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type BusinessPartnerPortalBusinessPartner } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-business-partner-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="externalId"
          >
            {{ t('business-partner-portal.business-partner.ExternalId') }}
          </label>
          <input
            id="externalId"
            [formField]="signalForm.externalId"
            hlmInput
          />
          @for (error of signalForm.externalId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="type"
          >
            {{ t('business-partner-portal.business-partner.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select-multiple [formField]="signalForm.type">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValues
                let-values
              >
                <hlm-select-values-content>
                  {{ t('business-partner-portal.business-partner.Type.' + values[0]) }}
                  @if (values.length > 1) {
                    (+{{ values.length - 1 }})
                  }
                </hlm-select-values-content>
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="CUSTOMER">
                {{ t('business-partner-portal.business-partner.Type.CUSTOMER') }}
              </hlm-select-item>
              <hlm-select-item value="SUPPLIER">
                {{ t('business-partner-portal.business-partner.Type.SUPPLIER') }}
              </hlm-select-item>
              <hlm-select-item value="VENDOR">
                {{ t('business-partner-portal.business-partner.Type.VENDOR') }}
              </hlm-select-item>
              <hlm-select-item value="AFFILIATE">
                {{ t('business-partner-portal.business-partner.Type.AFFILIATE') }}
              </hlm-select-item>
              <hlm-select-item value="PARTNER">
                {{ t('business-partner-portal.business-partner.Type.PARTNER') }}
              </hlm-select-item>
              <hlm-select-item value="OTHER">
                {{ t('business-partner-portal.business-partner.Type.OTHER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select-multiple>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="tin"
          >
            {{ t('business-partner-portal.business-partner.Tin') }}
          </label>
          <input
            id="tin"
            [formField]="signalForm.tin"
            hlmInput
          />
          @for (error of signalForm.tin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="email"
          >
            {{ t('business-partner-portal.business-partner.Email') }}
          </label>
          <input
            id="email"
            [formField]="signalForm.email"
            hlmInput
          />
          @for (error of signalForm.email().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="website"
          >
            {{ t('business-partner-portal.business-partner.Website') }}
          </label>
          <input
            id="website"
            [formField]="signalForm.website"
            hlmInput
          />
          @for (error of signalForm.website().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="phone"
          >
            {{ t('business-partner-portal.business-partner.Phone') }}
          </label>
          <input
            id="phone"
            [formField]="signalForm.phone"
            hlmInput
          />
          @for (error of signalForm.phone().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="phoneCountryPrefix"
          >
            {{ t('business-partner-portal.business-partner.PhoneCountryPrefix') }}
          </label>
          <input
            id="phoneCountryPrefix"
            [formField]="signalForm.phoneCountryPrefix"
            hlmInput
          />
          @for (error of signalForm.phoneCountryPrefix().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class BusinessPartnerFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalBusinessPartner | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BusinessPartnerPortalBusinessPartner>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    tenantId: string | null;
    externalId: string;
    type: string[];
    tin: string;
    email: string;
    website: string;
    phone: string;
    phoneCountryPrefix: string;
    phoneSanitized: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      tenantId: init?.tenantId ?? null,
      externalId: init?.externalId ?? '',
      type: init?.type ?? [],
      tin: init?.tin ?? '',
      email: init?.email ?? '',
      website: init?.website ?? '',
      phone: init?.phone ?? '',
      phoneCountryPrefix: init?.phoneCountryPrefix ?? '',
      phoneSanitized: init?.phoneSanitized ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.externalId, 64);
    required(path.type);
    maxLength(path.tin, 64);
    maxLength(path.email, 128);
    maxLength(path.website, 1022);
    maxLength(path.phone, 64);
    maxLength(path.phoneCountryPrefix, 4);
    maxLength(path.phoneSanitized, 64);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalBusinessPartner);
    });
  }
}
