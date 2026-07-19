/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type OAuthRefreshToken } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-refresh-token-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSwitchImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('o-auth')],
  template: `
    <ng-container *transloco="let t; scope: 'o-auth'">
      <form
        id="refresh-token-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="token"
          >
            {{ t('o-auth.refresh-token.Token') }}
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
            {{ t('o-auth.refresh-token.IsRevoked') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-9">
          <label
            hlmLabel
            for="expiresAt"
          >
            {{ t('o-auth.refresh-token.ExpiresAt') }}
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
export class RefreshTokenFormComponent {
  // inputs
  readonly initial = input<OAuthRefreshToken | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<OAuthRefreshToken>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    accessTokenId: string | null;
    token: string;
    isRevoked: boolean;
    expiresAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      accessTokenId: init?.accessTokenId ?? null,
      token: init?.token ?? '',
      isRevoked: init?.isRevoked ?? false,
      expiresAt: init?.expiresAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.token);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as OAuthRefreshToken);
    });
  }
}
