/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 *
 * #region AI customizations
 * D5/D6 (add-bpp-iam-provisioning, task 4.2): conditional credentials section
 * (password) shown only when `isUser` is true. The backend's `extend input`
 * (business-partner-portal-partner-contact-credentials.graphql) carries
 * `password` as a FLAT field on the create/update input — NOT nested under a
 * `user`/`credentials` object — so the model mirrors that shape exactly.
 * `password` is transient: never a partner-contact column, never hydrated
 * from `initial()`, and only threaded into the payload when `isUser` is true
 * and a value was entered (see submit()). Required only on the false→true
 * transition (new contact with isUser=true, or an edit that turns access on)
 * — matches BusinessPartnerPortalIamProvisioningService, which only consumes
 * `password` on that transition and no-ops on an already-provisioned sync.
 * #endregion AI customizations
 */
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { AuroraPasswordInput, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type BusinessPartnerPortalPartnerContact } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-partner-contact-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSwitchImports,
    AuroraPasswordInput,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="partner-contact-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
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

        <!-- #region AI customizations — conditional credentials group (D5/D6) -->
        @if (model().isUser) {
          <div class="col-span-12 mt-4 flex items-center gap-2 border-b pb-2 text-sm font-semibold">
            {{ t('business-partner-portal.partner-contact.CredentialsSectionTitle') }}
          </div>

          <hlm-field class="col-span-12 md:col-span-6">
            <label
              hlmLabel
              for="password"
            >
              {{ t('business-partner-portal.partner-contact.Password') }}
              @if (!wasUser()) {
                <span
                  aria-hidden="true"
                  class="text-muted-foreground/70 align-top text-xs"
                >
                  *
                </span>
              }
            </label>
            <aurora-password-input
              [inputId]="'password'"
              [formField]="signalForm.password"
              [showPasswordLabel]="t('ShowPassword')"
              [hidePasswordLabel]="t('HidePassword')"
              [generatePasswordLabel]="t('GeneratePassword')"
            />
            @for (error of signalForm.password().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
        }
        <!-- #endregion AI customizations -->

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
export class PartnerContactFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPartnerContact | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<BusinessPartnerPortalPartnerContact>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    tenantId: string | null;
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
    /* #region AI customizations — transient credentials field (D5/D6) */
    password: string;
    /* #endregion AI customizations */
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      tenantId: init?.tenantId ?? null,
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
      /* #region AI customizations */
      password: '',
      /* #endregion AI customizations */
    };
  });

  /* #region AI customizations — previous access state (D5/D6) */
  /** Whether the contact already had portal access BEFORE this edit session. */
  protected readonly wasUser = computed(() => Boolean(this.initial()?.isUser));
  /* #endregion AI customizations */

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

    /* #region AI customizations — credentials validators (D5/D6) */
    // Required only on the false→true access transition (matches the backend
    // provisioning service, which only consumes `password` on that transition
    // and no-ops when the contact was already a user — see file header).
    required(path.password, { when: () => this.model().isUser && !this.wasUser() });
    minLength(path.password, 8, { when: () => this.model().isUser });
    maxLength(path.password, 255);
    /* #endregion AI customizations */
  });

  submit(): void {
    submit(this.signalForm, async () => {
      /* #region AI customizations — thread password, never persist it (D5/D6) */
      const snapshot = this.model();
      const { password, ...rest } = snapshot;
      const payload: Record<string, unknown> = { ...rest };
      if (snapshot.isUser && password) {
        payload['password'] = password;
      }

      this.save.emit(payload as unknown as BusinessPartnerPortalPartnerContact);
      /* #endregion AI customizations */
    });
  }
}
