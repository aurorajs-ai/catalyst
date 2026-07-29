/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type OAuthAccessToken } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-access-token-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSwitchImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('o-auth')],
  template: `
    <ng-container *transloco="let t; scope: 'o-auth'">
      <form
        id="access-token-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="token"
          >
            {{ t('o-auth.access-token.Token') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <textarea
            id="token"
            aria-required="true"
            [formField]="signalForm.token"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.token().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('o-auth.access-token.Name') }}
          </label>
          <input
            id="name"
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isRevoked"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isRevoked"
              inputId="isRevoked"
            />
            {{ t('o-auth.access-token.IsRevoked') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-9">
          <label
            hlmLabel
            for="expiresAt"
          >
            {{ t('o-auth.access-token.ExpiresAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.expiresAt"
            inputId="expiresAt"
          />
          @for (error of signalForm.expiresAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AccessTokenFormComponent {
  // inputs
  readonly initial = input<OAuthAccessToken | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<OAuthAccessToken>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    clientId: string | null;
    accountId: string | null;
    token: string;
    name: string;
    isRevoked: boolean;
    expiresAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      clientId: init?.clientId ?? null,
      accountId: init?.accountId ?? null,
      token: init?.token ?? '',
      name: init?.name ?? '',
      isRevoked: init?.isRevoked ?? false,
      expiresAt: init?.expiresAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.token);
    maxLength(path.name, 128);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as OAuthAccessToken);
    });
  }
}
