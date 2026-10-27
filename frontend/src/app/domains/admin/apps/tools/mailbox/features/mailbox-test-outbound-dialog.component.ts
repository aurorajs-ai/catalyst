import { Component, linkedSignal, model, output, signal } from '@angular/core';
import { email, form, FormField, required } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';

/**
 * Asks for the recipient of the outbound connection test. The test sends a REAL e-mail, so the
 * address is validated here and only a valid one is emitted.
 */
@Component({
  selector: 'au-mailbox-test-outbound-dialog',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmButtonImports,
    HlmDialogImports,
    HlmFieldImports,
    HlmInputImports,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <hlm-dialog
        [state]="open() ? 'open' : 'closed'"
        (closed)="open.set(false)"
      >
        <hlm-dialog-content *hlmDialogPortal="let ctx">
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('tools.mailbox.TestOutbound') }}</h3>
            <p hlmDialogDescription>{{ t('tools.mailbox.TestOutboundDescription') }}</p>
          </hlm-dialog-header>
          <form
            id="mailbox-test-outbound-form"
            novalidate
            (submit)="$event.preventDefault(); confirm()"
          >
            <hlm-field>
              <label hlmFieldLabel>{{ t('tools.mailbox.TestRecipient') }}</label>
              <input
                id="testRecipient"
                aria-required="true"
                type="email"
                [formField]="signalForm.recipient"
                hlmInput
              />
              @if (submitted()) {
                @for (error of signalForm.recipient().errors(); track error.kind) {
                  <hlm-field-error [validator]="error.kind">
                    {{ error | validationMessage }}
                  </hlm-field-error>
                }
              }
            </hlm-field>
          </form>
          <hlm-dialog-footer>
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              type="submit"
              form="mailbox-test-outbound-form"
              hlmBtn
            >
              {{ t('tools.mailbox.SendTest') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class MailboxTestOutboundDialogComponent {
  readonly open = model(false);
  readonly confirmed = output<string>();

  protected readonly submitted = signal(false);

  // Reopening the dialog starts from a clean form.
  protected readonly model = linkedSignal<boolean, { recipient: string }>({
    source: this.open,
    computation: () => ({ recipient: '' }),
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.recipient);
    email(path.recipient);
  });

  confirm(): void {
    this.submitted.set(true);
    if (this.signalForm().invalid()) return;

    this.confirmed.emit(this.signalForm.recipient().value());
    this.model.set({ recipient: '' });
    this.submitted.set(false);
    this.open.set(false);
  }
}
