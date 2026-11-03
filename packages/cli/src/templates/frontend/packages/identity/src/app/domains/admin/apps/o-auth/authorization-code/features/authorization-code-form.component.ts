/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type OAuthAuthorizationCode } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-authorization-code-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('o-auth')],
  template: `
    <ng-container *transloco="let t; scope: 'o-auth'">
      <form
        id="authorization-code-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('o-auth.authorization-code.Code') }}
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
            {{ t('o-auth.authorization-code.RedirectUri') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="redirectUri"
            aria-required="true"
            [formField]="signalForm.redirectUri"
            hlmInput
          />
          @for (error of signalForm.redirectUri().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('o-auth.authorization-code.CodeChallenge') }}
          </label>
          <input
            id="codeChallenge"
            [formField]="signalForm.codeChallenge"
            hlmInput
          />
          @for (error of signalForm.codeChallenge().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('o-auth.authorization-code.CodeChallengeMethod') }}
          </label>
          <input
            id="codeChallengeMethod"
            [formField]="signalForm.codeChallengeMethod"
            hlmInput
          />
          @for (error of signalForm.codeChallengeMethod().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('o-auth.authorization-code.ExpiresAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [formField]="signalForm.expiresAt"
            inputId="expiresAt"
          />
          @for (error of signalForm.expiresAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-5">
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
              [formField]="signalForm.isUsed"
              inputId="isUsed"
            />
            {{ t('o-auth.authorization-code.IsUsed') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AuthorizationCodeFormComponent {
  // inputs
  readonly initial = input<OAuthAuthorizationCode | null>(null);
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
  readonly save = output<OAuthAuthorizationCode>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    clientId: string | null;
    accountId: string | null;
    redirectUri: string;
    scopes: string | null;
    codeChallenge: string;
    codeChallengeMethod: string;
    expiresAt: string | null;
    isUsed: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      clientId: init?.clientId ?? null,
      accountId: init?.accountId ?? null,
      redirectUri: init?.redirectUri ?? '',
      scopes: init?.scopes ?? null,
      codeChallenge: init?.codeChallenge ?? '',
      codeChallengeMethod: init?.codeChallengeMethod ?? '',
      expiresAt: init?.expiresAt ?? null,
      isUsed: init?.isUsed ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    required(path.redirectUri);
    maxLength(path.redirectUri, 2046);
    maxLength(path.codeChallenge, 128);
    maxLength(path.codeChallengeMethod, 16);
    required(path.expiresAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as OAuthAuthorizationCode);
    });
  }
}
