/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { AuroraPasswordInput, HlmPasswordStrength, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type OAuthApplication } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-application-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSwitchImports,
    AuroraPasswordInput,
    HlmPasswordStrength,
  ],
  providers: [provideTranslocoScope('o-auth')],
  template: `
    <ng-container *transloco="let t; scope: 'o-auth'">
      <form
        id="application-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('o-auth.application.Code') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="code"
            aria-required="true"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('o-auth.application.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('o-auth.application.TokenEndpointAuthMethod') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.tokenEndpointAuthMethod">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="tokenEndpointAuthMethod"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('o-auth.application.TokenEndpointAuthMethod.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="NONE">
                {{ t('o-auth.application.TokenEndpointAuthMethod.NONE') }}
              </hlm-select-item>
              <hlm-select-item value="CLIENT_SECRET_BASIC">
                {{ t('o-auth.application.TokenEndpointAuthMethod.CLIENT_SECRET_BASIC') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.tokenEndpointAuthMethod().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <!-- #region customizations -->
        @if (mode() === 'new') {
          <hlm-field class="col-span-12 md:col-span-6">
            <label hlmFieldLabel>
              {{ t('o-auth.application.Secret') }}
            </label>
            <aurora-password-input
              [inputId]="'secret'"
              [formField]="signalForm.secret"
              [showPasswordLabel]="t('ShowPassword')"
              [hidePasswordLabel]="t('HidePassword')"
              [generatePasswordLabel]="t('GeneratePassword')"
            />
            @for (error of signalForm.secret().errors(); track error.kind) {
              <hlm-field-error [validator]="error.kind">
                {{ error | validationMessage }}
              </hlm-field-error>
            }
          </hlm-field>
          <div class="col-span-12 md:col-span-6">
            <au-hlm-password-strength
              [password]="signalForm.secret().value()"
              [rules]="passwordRules"
            />
          </div>
        }
        <!-- #endregion customizations -->
        <hlm-field class="col-span-12 pt-9 md:col-span-6">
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
              [formField]="signalForm.isMaster"
              inputId="isMaster"
            />
            {{ t('o-auth.application.IsMaster') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class ApplicationFormComponent {
  // inputs
  readonly initial = input<OAuthApplication | null>(null);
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
  readonly save = output<OAuthApplication>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    name: string;
    tokenEndpointAuthMethod: string | null;
    secret: string;
    isMaster: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      name: init?.name ?? '',
      tokenEndpointAuthMethod: init?.tokenEndpointAuthMethod ?? null,
      secret: init?.secret ?? '',
      isMaster: init?.isMaster ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    required(path.name);
    maxLength(path.name, 128);
    required(path.tokenEndpointAuthMethod);
    maxLength(path.secret, 255);
  });
  protected readonly passwordRules = {
    minLength: 8,
    digit: true,
    specialCharacter: true,
    lowerCase: true,
    upperCase: true,
  };

  submit(): void {
    submit(this.signalForm, async () => {
      const { secret: _omitted, ...valueWithoutSecret } = this.model();
      this.save.emit(valueWithoutSecret as OAuthApplication);
    });
  }
}
