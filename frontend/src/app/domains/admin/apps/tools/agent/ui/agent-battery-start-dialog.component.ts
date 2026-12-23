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
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleDollarSign } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { finalize } from 'rxjs';
import { injectAgentManagerApi, type AgentVersion } from '../data-access/agent-manager.fetcher';
import { injectAgentErrorText, injectAgentNumberFormat } from '../data-access/agent-manager.format';

const REPETITIONS = [1, 3, 5];

/** Chooses the candidate and the repetitions, and says what the battery will spend. */
@Component({
  selector: 'au-agent-battery-start-dialog',
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmAlertImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmFieldImports,
    HlmNativeSelectImports,
    HlmSpinnerImports,
  ],
  providers: [provideTranslocoScope('tools'), provideIcons({ lucideCircleDollarSign })],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <hlm-dialog
        [state]="open() ? 'open' : 'closed'"
        (closed)="open.set(false)"
      >
        <hlm-dialog-content *hlmDialogPortal="let ctx">
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('tools.agent.StartBattery') }}</h3>
            <p hlmDialogDescription>{{ t('tools.agent.BatteryMessage') }}</p>
          </hlm-dialog-header>

          @if (failure(); as message) {
            <div
              hlmAlert
              variant="destructive"
            >
              <p hlmAlertDescription>{{ message }}</p>
            </div>
          }

          <hlm-field>
            <label
              for="battery-candidate"
              hlmFieldLabel
            >
              {{ t('tools.agent.CandidateVersion') }}
            </label>
            <hlm-native-select
              [value]="candidateId()"
              selectId="battery-candidate"
              (valueChange)="candidateId.set($event ?? '')"
            >
              @for (version of candidates(); track version.id) {
                <option
                  [selected]="version.id === candidateId()"
                  [value]="version.id"
                  hlmNativeSelectOption
                >
                  {{ labels()[version.id] }} ·
                  {{ t('tools.agent.VersionStatus.' + version.status) }}
                </option>
              }
            </hlm-native-select>
          </hlm-field>
          <hlm-field>
            <label
              for="battery-repetitions"
              hlmFieldLabel
            >
              {{ t('tools.agent.Repetitions') }}
            </label>
            <hlm-native-select
              [value]="repetitions().toString()"
              selectId="battery-repetitions"
              (valueChange)="repetitions.set(+($event ?? 1))"
            >
              @for (option of repetitionOptions; track option) {
                <option
                  [selected]="option === repetitions()"
                  [value]="option.toString()"
                  hlmNativeSelectOption
                >
                  {{ option }}
                </option>
              }
            </hlm-native-select>
          </hlm-field>

          <div
            aria-live="polite"
            hlmAlert
          >
            <ng-icon
              name="lucideCircleDollarSign"
              hlmAlertIcon
            />
            <h4 hlmAlertTitle>
              {{ t('tools.agent.ModelCalls', { calls: formatNumber(calls()) }) }}
            </h4>
            <div hlmAlertDescription>
              <p>
                {{
                  t('tools.agent.CallsBreakdown', {
                    cases: formatNumber(caseCount()),
                    repetitions: repetitions(),
                    versions: versionCount(),
                  })
                }}
              </p>
              @if (!hasActive()) {
                <p>{{ t('tools.agent.NoActiveVersion') }}</p>
              }
              <p class="font-medium">{{ t('tools.agent.CallsCostMoney') }}</p>
            </div>
          </div>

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
              type="button"
              [disabled]="!candidateId() || !caseCount() || saving()"
              hlmBtn
              (click)="start()"
            >
              @if (saving()) {
                <hlm-spinner />
              }
              {{ t('tools.agent.StartBattery') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class AgentBatteryStartDialogComponent {
  // injections
  private readonly api = injectAgentManagerApi();
  private readonly errorText = injectAgentErrorText();
  private readonly transloco = inject(TranslocoService);
  protected readonly formatNumber = injectAgentNumberFormat();

  // inputs
  readonly open = model(false);
  readonly candidates = input.required<AgentVersion[]>();
  readonly labels = input.required<Record<string, string>>();
  readonly caseCount = input.required<number>();
  readonly hasActive = input.required<boolean>();

  // outputs
  readonly started = output<void>();

  // state
  protected readonly repetitionOptions = REPETITIONS;
  protected readonly saving = signal(false);
  protected readonly candidateId = linkedSignal(() => this.candidates()[0]?.id ?? '');
  protected readonly repetitions = linkedSignal<boolean, number>({
    source: this.open,
    computation: () => REPETITIONS[0],
  });
  protected readonly failure = linkedSignal<boolean, string | null>({
    source: this.open,
    computation: () => null,
  });
  protected readonly versionCount = computed(() => (this.hasActive() ? 2 : 1));
  protected readonly calls = computed(
    () => this.caseCount() * this.repetitions() * this.versionCount(),
  );

  protected start(): void {
    this.saving.set(true);
    this.failure.set(null);
    this.api
      .startBattery({ candidateVersionId: this.candidateId(), repetitions: this.repetitions() })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          toast.success(this.transloco.translate('tools.agent.BatteryStarted'));
          this.open.set(false);
          this.started.emit();
        },
        error: (error: unknown) => this.failure.set(this.errorText(error)),
      });
  }
}
