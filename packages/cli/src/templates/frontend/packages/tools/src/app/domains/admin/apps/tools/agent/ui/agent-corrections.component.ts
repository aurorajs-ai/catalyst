import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CurrentAccountService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBrainCircuit, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { ToolsAgentCorrectionStatusEnum } from '@src/src/app/aurora.types';
import { finalize } from 'rxjs';
import { formatJson, groupCorrections } from '../data-access/agent-manager.derive';
import {
  injectAgentManagerApi,
  type AgentCorrection,
  type AgentMajor,
} from '../data-access/agent-manager.fetcher';

/** The differences of the runs of one major version, for a person to classify. */
@Component({
  selector: 'au-agent-corrections',
  imports: [
    DatePipe,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmFieldImports,
    HlmSpinnerImports,
    HlmSwitchImports,
    HlmTableImports,
  ],
  providers: [provideTranslocoScope('tools'), provideIcons({ lucideBrainCircuit, lucideX })],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      class="space-y-3"
    >
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-muted-foreground text-sm">{{ t('tools.agent.CorrectionsDescription') }}</p>
        <label class="flex items-center gap-2 text-sm">
          <hlm-switch [(checked)]="showReviewed" />
          {{ t('tools.agent.ShowReviewed') }}
        </label>
      </div>

      @if (corrections.isLoading() && !corrections.hasValue()) {
        <div class="flex justify-center py-6">
          <hlm-spinner [aria-label]="t('tools.agent.Loading')" />
        </div>
      }

      @for (group of groups(); track group.runId) {
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('tools.agent.Run', { run: group.runId }) }}</h3>
            <p hlmCardDescription>{{ group.createdAt | date: 'dd-MM-yyyy HH:mm' }}</p>
          </div>
          <div
            class="space-y-2"
            hlmCardContent
          >
            <div
              class="rounded-md border"
              hlmTableContainer
            >
              <table hlmTable>
                <thead hlmTHead>
                  <tr hlmTr>
                    <th hlmTh>{{ t('tools.agent.InputField') }}</th>
                    <th hlmTh>{{ t('tools.agent.AnsweredValue') }}</th>
                    <th hlmTh>{{ t('tools.agent.FinalValue') }}</th>
                    <th hlmTh>{{ t('tools.agent.Review') }}</th>
                    @if (canReview()) {
                      <th hlmTh>{{ t('tools.agent.Classification') }}</th>
                    }
                  </tr>
                </thead>
                <tbody hlmTBody>
                  @for (correction of group.corrections; track correction.id) {
                    <tr hlmTr>
                      <td
                        class="font-mono"
                        hlmTd
                      >
                        {{ correction.fieldPath }}
                      </td>
                      <td hlmTd>
                        <pre class="text-xs whitespace-pre-wrap">{{
                          format(correction.answeredValue)
                        }}</pre>
                      </td>
                      <td hlmTd>
                        <pre class="text-xs whitespace-pre-wrap">{{
                          format(correction.finalValue)
                        }}</pre>
                      </td>
                      <td hlmTd>
                        {{ t('tools.agent.CorrectionStatus.' + correction.status) }}
                      </td>
                      @if (canReview()) {
                        <td hlmTd>
                          <div class="flex gap-2">
                            <button
                              type="button"
                              [attr.aria-label]="
                                t('tools.agent.MarkAgentErrorOf', { path: correction.fieldPath })
                              "
                              [attr.aria-pressed]="correction.status === status.AGENT_ERROR"
                              [disabled]="saving() || isLocked(group.runId)"
                              [variant]="
                                correction.status === status.AGENT_ERROR ? 'default' : 'outline'
                              "
                              hlmBtn
                              size="sm"
                              (click)="review(correction, status.AGENT_ERROR)"
                            >
                              <ng-icon name="lucideBrainCircuit" />
                              {{ t('tools.agent.MarkAgentError') }}
                            </button>
                            <button
                              type="button"
                              [attr.aria-label]="
                                t('tools.agent.DiscardOf', { path: correction.fieldPath })
                              "
                              [attr.aria-pressed]="correction.status === status.DISCARDED"
                              [disabled]="saving() || isLocked(group.runId)"
                              [variant]="
                                correction.status === status.DISCARDED ? 'default' : 'outline'
                              "
                              hlmBtn
                              size="sm"
                              (click)="review(correction, status.DISCARDED)"
                            >
                              <ng-icon name="lucideX" />
                              {{ t('tools.agent.Discard') }}
                            </button>
                          </div>
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            @if (outcomeOf(group); as outcome) {
              <p
                role="status"
                class="text-sm font-medium"
              >
                {{ t(outcome.key, outcome.params) }}
              </p>
            }
            @if (isLocked(group.runId)) {
              <p class="text-muted-foreground text-sm">{{ t('tools.agent.RunHasCase') }}</p>
            }
          </div>
        </section>
      } @empty {
        @if (corrections.hasValue()) {
          <p class="text-muted-foreground text-sm">{{ t('tools.agent.NoCorrections') }}</p>
        }
      }
    </div>
  `,
})
export class AgentCorrectionsComponent {
  // injections
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();

  // inputs
  readonly major = input.required<AgentMajor>();

  // permissions
  protected readonly canReview = computed(() =>
    this.account.hasPermission('tools.agentCorrection.review'),
  );
  private readonly canReadCases = computed(() => this.account.hasPermission('tools.agentCase.get'));

  // state
  protected readonly status = ToolsAgentCorrectionStatusEnum;
  protected readonly format = formatJson;
  protected readonly saving = signal(false);
  protected readonly showReviewed = signal(false);
  /** Runs classified in this visit stay on the screen with what came of them. */
  private readonly reviewed = linkedSignal<string, ReadonlySet<string>>({
    source: () => this.major().id,
    computation: () => new Set(),
  });
  protected readonly corrections = rxResource({
    params: () => this.major().id,
    stream: ({ params }) => this.api.getCorrections(params),
  });
  // A run that made a case is the one a case of the major version names.
  private readonly cases = rxResource({
    params: () => (this.canReadCases() ? this.major().id : undefined),
    stream: ({ params }) => this.api.getCases(params),
  });
  private readonly allGroups = computed(() =>
    groupCorrections(this.corrections.hasValue() ? this.corrections.value() : []),
  );
  protected readonly groups = computed(() =>
    this.allGroups().filter(
      (group) => this.showReviewed() || group.isPending || this.reviewed().has(group.runId),
    ),
  );

  protected isLocked(runId: string): boolean {
    return !!this.caseOf(runId);
  }

  /** What came of a run once none of its differences is pending. */
  protected outcomeOf(group: {
    runId: string;
    isPending: boolean;
    corrections: AgentCorrection[];
  }) {
    if (group.isPending || !this.reviewed().has(group.runId)) return null;

    if (group.corrections.every(({ status }) => status === this.status.DISCARDED)) {
      return { key: 'tools.agent.AllDiscarded' };
    }
    if (!this.canReadCases()) return { key: 'tools.agent.ReviewFinished' };
    // Until the cases are read again there is nothing to say.
    if (this.cases.isLoading()) return null;
    const testCase = this.caseOf(group.runId);

    return testCase
      ? { key: 'tools.agent.CaseCreated', params: { name: testCase.name } }
      : { key: 'tools.agent.CaseNotPossible' };
  }

  protected review(correction: AgentCorrection, status: ToolsAgentCorrectionStatusEnum): void {
    this.saving.set(true);
    this.api
      .reviewCorrection({ id: correction.id, status })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.reviewed.update((runs) => new Set(runs).add(correction.runId));
          this.corrections.reload();
          this.cases.reload();
        },
        // The error link has already shown the message.
        error: () => undefined,
      });
  }

  private caseOf(runId: string) {
    return this.cases.hasValue()
      ? this.cases.value().find((testCase) => testCase.runId === runId)
      : undefined;
  }
}
