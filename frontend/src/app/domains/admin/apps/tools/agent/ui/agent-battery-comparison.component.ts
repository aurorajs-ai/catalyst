import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CurrentAccountService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideShuffle, lucideTrendingDown } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { formatJson, median, rowValue } from '../data-access/agent-manager.derive';
import {
  injectAgentManagerApi,
  type AgentBatteryResult,
  type AgentBatteryRun,
} from '../data-access/agent-manager.fetcher';
import { injectAgentNumberFormat } from '../data-access/agent-manager.format';

interface Answer {
  repetition: number;
  value: string | null;
}

/** The result of one battery: figures per field and version, and the cases that differ. */
@Component({
  selector: 'au-agent-battery-comparison',
  imports: [
    NgTemplateOutlet,
    TranslocoDirective,
    NgIcon,
    HlmBadgeImports,
    HlmSpinnerImports,
    HlmTableImports,
  ],
  providers: [provideTranslocoScope('tools'), provideIcons({ lucideShuffle, lucideTrendingDown })],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      class="space-y-4"
    >
      @if (figures(); as figures) {
        <p class="text-sm">
          {{ t('tools.agent.ComparedCases', { count: figures.comparedCases }) }}
        </p>

        @if (batteryRun().activeVersionId) {
          <div
            data-testid="fields"
            class="rounded-md border"
            hlmTableContainer
          >
            <table hlmTable>
              <thead hlmTHead>
                <tr hlmTr>
                  <th hlmTh>{{ t('tools.agent.InputField') }}</th>
                  <th hlmTh>{{ t('tools.agent.CheckedCases') }}</th>
                  <th hlmTh>{{ t('tools.agent.CandidateHits') }}</th>
                  <th hlmTh>{{ t('tools.agent.ActiveHits') }}</th>
                  <th hlmTh>{{ t('tools.agent.Difference') }}</th>
                  <th hlmTh>{{ t('tools.agent.Warnings') }}</th>
                </tr>
              </thead>
              <tbody hlmTBody>
                @for (field of figures.fields; track field.field) {
                  <tr hlmTr>
                    <td
                      class="font-mono"
                      hlmTd
                    >
                      {{ field.field }}
                    </td>
                    <td hlmTd>{{ field.cases }}</td>
                    <td hlmTd>{{ field.candidateHits }}</td>
                    <td hlmTd>{{ field.activeHits }}</td>
                    <td hlmTd>{{ signed(field.difference) }}</td>
                    <td hlmTd>
                      @if (field.isWorse) {
                        <span
                          hlmBadge
                          variant="destructive"
                        >
                          <ng-icon name="lucideTrendingDown" />
                          {{ t('tools.agent.Worse') }}
                        </span>
                      }
                      @if (field.isUnstable) {
                        <span
                          hlmBadge
                          variant="outline"
                        >
                          <ng-icon name="lucideShuffle" />
                          {{ t('tools.agent.Unstable') }}
                        </span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p class="text-muted-foreground text-sm">{{ t('tools.agent.NoActiveVersion') }}</p>
        }

        <div
          data-testid="versions"
          class="rounded-md border"
          hlmTableContainer
        >
          <table hlmTable>
            <thead hlmTHead>
              <tr hlmTr>
                <th hlmTh>{{ t('tools.agent.Version') }}</th>
                <th hlmTh>{{ t('tools.agent.InputTokens') }}</th>
                <th hlmTh>{{ t('tools.agent.OutputTokens') }}</th>
                <th hlmTh>{{ t('tools.agent.MedianDuration') }}</th>
                <th hlmTh>{{ t('tools.agent.Errors') }}</th>
              </tr>
            </thead>
            <tbody hlmTBody>
              @for (row of versionRows(); track row.versionId) {
                <tr hlmTr>
                  <td hlmTd>{{ row.label }}</td>
                  <td hlmTd>{{ formatNumber(row.inputTokens) }}</td>
                  <td hlmTd>{{ formatNumber(row.outputTokens) }}</td>
                  <td hlmTd>{{ row.duration }}</td>
                  <td hlmTd>{{ row.errors }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (batteryRun().activeVersionId) {
          <section
            data-testid="differing"
            class="space-y-2"
          >
            <h4 class="text-sm font-semibold">{{ t('tools.agent.DifferingCases') }}</h4>
            @for (testCase of differing(); track testCase.id) {
              <details class="rounded-md border p-3">
                <summary class="cursor-pointer text-sm font-medium">{{ testCase.name }}</summary>
                <div hlmTableContainer>
                  <table hlmTable>
                    <thead hlmTHead>
                      <tr hlmTr>
                        <th hlmTh>{{ t('tools.agent.InputField') }}</th>
                        @if (canReadCases()) {
                          <th hlmTh>{{ t('tools.agent.Expected') }}</th>
                        }
                        <th hlmTh>{{ t('tools.agent.CandidateAnswer') }}</th>
                        <th hlmTh>{{ t('tools.agent.ActiveAnswer') }}</th>
                      </tr>
                    </thead>
                    <tbody hlmTBody>
                      @for (field of testCase.fields; track field.field) {
                        <tr hlmTr>
                          <td
                            class="align-top font-mono"
                            hlmTd
                          >
                            {{ field.field }}
                          </td>
                          @if (canReadCases()) {
                            <td
                              class="align-top"
                              hlmTd
                            >
                              <pre class="text-xs whitespace-pre-wrap">{{ field.expected }}</pre>
                            </td>
                          }
                          <td
                            class="align-top"
                            hlmTd
                          >
                            <ng-container
                              *ngTemplateOutlet="answers; context: { $implicit: field.candidate }"
                            />
                          </td>
                          <td
                            class="align-top"
                            hlmTd
                          >
                            <ng-container
                              *ngTemplateOutlet="answers; context: { $implicit: field.active }"
                            />
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </details>
            } @empty {
              <p class="text-muted-foreground text-sm">{{ t('tools.agent.NoDifferingCases') }}</p>
            }
          </section>
        }

        @if (errorCases().length) {
          <section
            data-testid="errors"
            class="space-y-2"
          >
            <h4 class="text-sm font-semibold">{{ t('tools.agent.ErrorCases') }}</h4>
            <p class="text-muted-foreground text-sm">{{ t('tools.agent.ErrorCasesMessage') }}</p>
            <ul class="space-y-2 text-sm">
              @for (testCase of errorCases(); track testCase.id) {
                <li class="rounded-md border p-3">
                  <span class="font-medium">{{ testCase.name }}</span>
                  @for (error of testCase.errors; track $index) {
                    <p class="text-muted-foreground">{{ error }}</p>
                  }
                </li>
              }
            </ul>
          </section>
        }

        <ng-template
          #answers
          let-list
        >
          @for (answer of list; track answer.repetition) {
            <p class="text-muted-foreground text-xs">
              {{ t('tools.agent.Repetition', { number: answer.repetition }) }}
            </p>
            <pre class="text-xs whitespace-pre-wrap">{{ answer.value ?? '—' }}</pre>
          }
        </ng-template>
      } @else if (comparison.isLoading()) {
        <div class="flex justify-center py-6">
          <hlm-spinner [aria-label]="t('tools.agent.Loading')" />
        </div>
      }
    </div>
  `,
})
export class AgentBatteryComparisonComponent {
  // injections
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();
  protected readonly formatNumber = injectAgentNumberFormat();

  // inputs
  readonly batteryRun = input.required<AgentBatteryRun>();
  readonly versionLabels = input.required<Record<string, string>>();
  readonly listKeys = input.required<Record<string, string[]>>();

  // permissions
  protected readonly canReadCases = computed(() =>
    this.account.hasPermission('tools.agentCase.get'),
  );

  // state
  protected readonly comparison = rxResource({
    params: () => this.batteryRun().id,
    stream: ({ params }) => this.api.getBatteryComparison(params),
  });
  private readonly results = rxResource({
    params: () => this.batteryRun().id,
    stream: ({ params }) => this.api.getBatteryResults(params),
  });
  protected readonly figures = computed(() =>
    this.comparison.hasValue() ? this.comparison.value() : null,
  );
  private readonly resultRows = computed<AgentBatteryResult[]>(() =>
    this.results.hasValue() ? this.results.value() : [],
  );
  private readonly expectations = rxResource({
    params: () => {
      const figures = this.figures();
      if (!figures || !this.canReadCases()) return undefined;
      const ids = [
        ...new Set([
          ...figures.differingCases.map((differing) => differing.agentCaseId),
          ...figures.errorCaseIds,
        ]),
      ];

      return ids.length ? ids : undefined;
    },
    stream: ({ params }) => this.api.getCaseExpectations(params),
  });
  private readonly cases = computed(
    () =>
      new Map(
        (this.expectations.hasValue() ? this.expectations.value() : []).map((testCase) => [
          testCase.id,
          testCase,
        ]),
      ),
  );
  protected readonly versionRows = computed(() =>
    (this.figures()?.versions ?? []).map((version) => {
      const own = this.resultRows().filter((result) => result.versionId === version.versionId);
      const duration = median(own.map((result) => result.durationMs));

      return {
        ...version,
        label: this.versionLabels()[version.versionId] ?? '—',
        duration: duration === null ? '—' : `${this.formatNumber(duration)} ms`,
        errors: own.filter((result) => result.error).length,
      };
    }),
  );
  protected readonly differing = computed(() =>
    (this.figures()?.differingCases ?? []).map(({ agentCaseId, fields }) => {
      const { candidateVersionId, activeVersionId } = this.batteryRun();
      const expected = this.cases().get(agentCaseId)?.expectedValues;

      return {
        id: agentCaseId,
        name: this.cases().get(agentCaseId)?.name ?? agentCaseId,
        fields: fields.map((field) => ({
          field,
          expected: formatJson(rowValue(expected, field, this.listKeys())),
          candidate: this.answersOf(agentCaseId, candidateVersionId, field),
          active: this.answersOf(agentCaseId, activeVersionId, field),
        })),
      };
    }),
  );
  protected readonly errorCases = computed(() =>
    (this.figures()?.errorCaseIds ?? []).map((id) => ({
      id,
      name: this.cases().get(id)?.name ?? id,
      errors: [
        ...new Set(
          this.resultRows()
            .filter((result) => result.agentCaseId === id && result.error)
            .map((result) => `${this.versionLabels()[result.versionId] ?? '—'}: ${result.error}`),
        ),
      ],
    })),
  );

  protected signed(difference: number | null | undefined): string {
    if (difference === null || difference === undefined) return '—';

    return difference > 0 ? `+${difference}` : `${difference}`;
  }

  private answersOf(caseId: string, versionId: unknown, field: string): Answer[] {
    return this.resultRows()
      .filter((result) => result.agentCaseId === caseId && result.versionId === versionId)
      .map((result) => ({
        repetition: result.repetition,
        value: formatJson(rowValue(result.output, field, this.listKeys())),
      }));
  }
}
