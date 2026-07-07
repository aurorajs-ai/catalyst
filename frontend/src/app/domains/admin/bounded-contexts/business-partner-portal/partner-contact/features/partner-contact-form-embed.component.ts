/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type BusinessPartnerPortalPartnerContact } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-partner-contact-form-embed',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSwitchImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="firstName"
          >
            {{ t('business-partner-portal.partner-contact.FirstName') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="firstName"
            aria-required="true"
            [formField]="signalForm.firstName"
            hlmInput
          />
          @for (error of signalForm.firstName().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="lastName"
          >
            {{ t('business-partner-portal.partner-contact.LastName') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="lastName"
            aria-required="true"
            [formField]="signalForm.lastName"
            hlmInput
          />
          @for (error of signalForm.lastName().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="position"
          >
            {{ t('business-partner-portal.partner-contact.Position') }}
          </label>
          <input
            id="position"
            [formField]="signalForm.position"
            hlmInput
          />
          @for (error of signalForm.position().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="department"
          >
            {{ t('business-partner-portal.partner-contact.Department') }}
          </label>
          <input
            id="department"
            [formField]="signalForm.department"
            hlmInput
          />
          @for (error of signalForm.department().errors(); track error.kind) {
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
            {{ t('business-partner-portal.partner-contact.Email') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="phone"
          >
            {{ t('business-partner-portal.partner-contact.Phone') }}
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
            {{ t('business-partner-portal.partner-contact.PhoneCountryPrefix') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="mobile"
          >
            {{ t('business-partner-portal.partner-contact.Mobile') }}
          </label>
          <input
            id="mobile"
            [formField]="signalForm.mobile"
            hlmInput
          />
          @for (error of signalForm.mobile().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="mobileCountryPrefix"
          >
            {{ t('business-partner-portal.partner-contact.MobileCountryPrefix') }}
          </label>
          <input
            id="mobileCountryPrefix"
            [formField]="signalForm.mobileCountryPrefix"
            hlmInput
          />
          @for (error of signalForm.mobileCountryPrefix().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isPrincipal"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isPrincipal"
              inputId="isPrincipal"
            />
            {{ t('business-partner-portal.partner-contact.IsPrincipal') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('business-partner-portal.partner-contact.IsActive') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isUser"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isUser"
              inputId="isUser"
            />
            {{ t('business-partner-portal.partner-contact.IsUser') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="notes"
          >
            {{ t('business-partner-portal.partner-contact.Notes') }}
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
export class PartnerContactFormEmbedComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPartnerContact | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

  // outputs
  readonly save = output<BusinessPartnerPortalPartnerContact>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    businessPartnerId: string | null;
    firstName: string;
    lastName: string;
    position: string;
    department: string;
    email: string;
    phone: string;
    phoneCountryPrefix: string;
    phoneSanitized: string;
    mobile: string;
    mobileCountryPrefix: string;
    mobileSanitized: string;
    isPrincipal: boolean;
    isActive: boolean;
    isUser: boolean;
    accountId: string | null;
    notes: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      businessPartnerId: init?.businessPartnerId ?? null,
      firstName: init?.firstName ?? '',
      lastName: init?.lastName ?? '',
      position: init?.position ?? '',
      department: init?.department ?? '',
      email: init?.email ?? '',
      phone: init?.phone ?? '',
      phoneCountryPrefix: init?.phoneCountryPrefix ?? '',
      phoneSanitized: init?.phoneSanitized ?? '',
      mobile: init?.mobile ?? '',
      mobileCountryPrefix: init?.mobileCountryPrefix ?? '',
      mobileSanitized: init?.mobileSanitized ?? '',
      isPrincipal: init?.isPrincipal ?? false,
      isActive: init?.isActive ?? false,
      isUser: init?.isUser ?? false,
      accountId: init?.accountId ?? null,
      notes: init?.notes ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.firstName);
    maxLength(path.firstName, 128);
    required(path.lastName);
    maxLength(path.lastName, 128);
    maxLength(path.position, 128);
    maxLength(path.department, 128);
    required(path.email);
    maxLength(path.email, 128);
    maxLength(path.phone, 64);
    maxLength(path.phoneCountryPrefix, 4);
    maxLength(path.phoneSanitized, 64);
    maxLength(path.mobile, 64);
    maxLength(path.mobileCountryPrefix, 4);
    maxLength(path.mobileSanitized, 64);
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      const payload = {
        ...this.model(),
        tenantId: this.parentValue(),
      } as unknown as BusinessPartnerPortalPartnerContact;
      this.save.emit(payload);
    });
  }
}
