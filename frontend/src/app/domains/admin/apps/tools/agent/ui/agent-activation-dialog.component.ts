import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { finalize } from 'rxjs';
import { readAgentApiError, type AgentApiError } from '../data-access/agent-manager.derive';
import { injectAgentManagerApi, type AgentVersion } from '../data-access/agent-manager.fetcher';
import { injectAgentErrorText } from '../data-access/agent-manager.format';

const REGRESSION = 'tools.error.agentActivationRegression';
/** The refusals that a written reason lifts. */
const REASON_REFUSALS = [REGRESSION, 'tools.error.agentActivationReasonRequired'];

/**
 * Activation of a draft, or rollback to a retired version. The reason is asked only when the API
 * demands it.
 */
@Component({
  selector: 'au-agent-activation-dialog',
  imports: [
    FormField,
    TranslocoDirective,
    HlmAlertImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmFieldImports,
    HlmSpinnerImports,
    HlmTextareaImports,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <hlm-dialog
        [state]="version() ? 'open' : 'closed'"
        (closed)="version.set(null)"
      >
        <hlm-dialog-content *hlmDialogPortal="let ctx">
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('tools.agent.ActivateTitle', { version: label() }) }}</h3>
            <p hlmDialogDescription>{{ t('tools.agent.ActivateMessage') }}</p>
          </hlm-dialog-header>

          @if (refusal(); as refusal) {
            <div
              hlmAlert
              variant="destructive"
            >
              <div hlmAlertDescription>
                <p>
                  {{
                    isRegression()
                      ? t('tools.agent.RegressionMessage')
                      : t('tools.agent.ReasonRequiredMessage')
                  }}
                </p>
                @if (refusal.fields.length) {
                  <ul class="list-inside list-disc font-mono">
                    @for (field of refusal.fields; track field) {
                      <li>{{ field }}</li>
                    }
                  </ul>
                }
              </div>
            </div>
          }
          @if (failure(); as message) {
            <div
              hlmAlert
              variant="destructive"
            >
              <p hlmAlertDescription>{{ message }}</p>
            </div>
          }

          <form
            id="agent-activation-form"
            novalidate
            (submit)="$event.preventDefault(); activate()"
          >
            @if (refusal()) {
              <hlm-field>
                <label
                  for="agent-activation-reason"
                  hlmFieldLabel
                >
                  {{ t('tools.agent.Reason') }}
                </label>
                <textarea
                  id="agent-activation-reason"
                  aria-required="true"
                  [formField]="signalForm.reason"
                  hlmTextarea
                ></textarea>
              </hlm-field>
            }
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
              [disabled]="saving() || isReasonMissing()"
              form="agent-activation-form"
              hlmBtn
            >
              @if (saving()) {
                <hlm-spinner />
              }
              {{ t('tools.agent.Activate') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class AgentActivationDialogComponent {
  // injections
  private readonly api = injectAgentManagerApi();
  private readonly errorText = injectAgentErrorText();
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly version = model<AgentVersion | null>(null);
  readonly label = input('');

  // outputs
  readonly activated = output<void>();

  // state: each version starts clean
  protected readonly saving = signal(false);
  protected readonly refusal = linkedSignal<AgentVersion | null, AgentApiError | null>({
    source: this.version,
    computation: () => null,
  });
  protected readonly failure = linkedSignal<AgentVersion | null, string | null>({
    source: this.version,
    computation: () => null,
  });
  protected readonly isRegression = computed(() => this.refusal()?.translation === REGRESSION);

  // form
  private readonly model = linkedSignal<AgentVersion | null, { reason: string }>({
    source: this.version,
    computation: () => ({ reason: '' }),
  });
  protected readonly signalForm = form(this.model);
  protected readonly isReasonMissing = computed(
    () => !!this.refusal() && !this.model().reason.trim(),
  );

  protected activate(): void {
    const { id } = this.version()!;
    const reason = this.model().reason.trim();

    this.saving.set(true);
    this.failure.set(null);
    this.api
      .activate(reason ? { id, reason } : { id })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          toast.success(
            this.transloco.translate('tools.agent.Activated', { version: this.label() }),
          );
          this.version.set(null);
          this.activated.emit();
        },
        error: (error: unknown) => {
          const refusal = readAgentApiError(error);

          if (REASON_REFUSALS.includes(refusal.translation ?? '')) {
            this.refusal.set(refusal);
          } else {
            this.failure.set(this.errorText(error));
          }
        },
      });
  }
}
