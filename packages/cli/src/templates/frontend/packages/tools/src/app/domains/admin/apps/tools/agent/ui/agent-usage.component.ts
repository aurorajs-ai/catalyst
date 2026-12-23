import { Component, computed, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DatePicker } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { defaultUsagePeriod, usagePeriodBounds } from '../data-access/agent-manager.derive';
import { injectAgentManagerApi } from '../data-access/agent-manager.fetcher';
import { injectAgentNumberFormat } from '../data-access/agent-manager.format';

/** Figures of the runs of a period per version, and the monthly limit with its consumption. */
@Component({
  selector: 'au-agent-usage',
  imports: [
    TranslocoDirective,
    NgIcon,
    DatePicker,
    HlmBadgeImports,
    HlmCardImports,
    HlmFieldImports,
    HlmProgressImports,
    HlmTableImports,
  ],
  providers: [provideTranslocoScope('tools'), provideIcons({ lucideTriangleAlert })],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      class="space-y-3"
    >
      @if (figures(); as figures) {
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('tools.agent.MonthlyLimit') }}</h3>
            <p hlmCardDescription>{{ t('tools.agent.MonthlyLimitDescription') }}</p>
          </div>
          <div
            class="space-y-3"
            hlmCardContent
          >
            <dl class="flex flex-wrap gap-x-8 gap-y-2 text-sm">
              <div>
                <dt class="text-muted-foreground">{{ t('tools.agent.MonthTokens') }}</dt>
                <dd
                  data-testid="month-tokens"
                  class="text-lg font-semibold"
                >
                  {{ formatNumber(figures.monthTokens) }}
                </dd>
              </div>
              <div>
                <dt class="text-muted-foreground">{{ t('tools.agent.Limit') }}</dt>
                <dd
                  data-testid="month-limit"
                  class="text-lg font-semibold"
                >
                  {{
                    figures.monthlyTokenLimit === null || figures.monthlyTokenLimit === undefined
                      ? t('tools.agent.NoLimit')
                      : formatNumber(figures.monthlyTokenLimit)
                  }}
                </dd>
              </div>
            </dl>
            @if (figures.monthlyTokenLimit; as limit) {
              <hlm-progress
                [attr.aria-label]="t('tools.agent.MonthTokens')"
                [max]="limit"
                [value]="consumed()"
              >
                <hlm-progress-indicator />
              </hlm-progress>
            }
            @if (figures.isLimitReached) {
              <span
                hlmBadge
                variant="destructive"
              >
                <ng-icon name="lucideTriangleAlert" />
                {{ t('tools.agent.LimitReached') }}
              </span>
            }
          </div>
        </section>
      }

      <div class="flex flex-col gap-3 sm:flex-row">
        <hlm-field class="sm:w-48">
          <label
            for="agent-usage-from"
            hlmFieldLabel
          >
            {{ t('tools.agent.From') }}
          </label>
          <au-date-picker
            [(value)]="from"
            inputId="agent-usage-from"
          />
        </hlm-field>
        <hlm-field class="sm:w-48">
          <label
            for="agent-usage-to"
            hlmFieldLabel
          >
            {{ t('tools.agent.To') }}
          </label>
          <au-date-picker
            [(value)]="to"
            inputId="agent-usage-to"
          />
        </hlm-field>
      </div>

      @if (!bounds()) {
        <p
          role="alert"
          class="text-destructive text-sm"
        >
          {{ t('tools.agent.InvalidPeriod') }}
        </p>
      } @else {
        <div
          class="rounded-md border"
          hlmTableContainer
        >
          <table hlmTable>
            <thead hlmTHead>
              <tr hlmTr>
                <th hlmTh>{{ t('tools.agent.Version') }}</th>
                <th hlmTh>{{ t('tools.agent.Calls') }}</th>
                <th hlmTh>{{ t('tools.agent.Errors') }}</th>
                <th hlmTh>{{ t('tools.agent.MedianDuration') }}</th>
                <th hlmTh>{{ t('tools.agent.P95Duration') }}</th>
                <th hlmTh>{{ t('tools.agent.InputTokens') }}</th>
                <th hlmTh>{{ t('tools.agent.OutputTokens') }}</th>
              </tr>
            </thead>
            <tbody hlmTBody>
              @for (row of figures()?.versions; track row.versionId) {
                <tr hlmTr>
                  <td hlmTd>{{ row.version }}</td>
                  <td hlmTd>{{ formatNumber(row.runs) }}</td>
                  <td hlmTd>{{ formatNumber(row.failures) }}</td>
                  <td hlmTd>{{ duration(row.medianDurationMs) }}</td>
                  <td hlmTd>{{ duration(row.p95DurationMs) }}</td>
                  <td hlmTd>{{ formatNumber(row.inputTokens) }}</td>
                  <td hlmTd>{{ formatNumber(row.outputTokens) }}</td>
                </tr>
              } @empty {
                <tr hlmTr>
                  <td
                    class="text-muted-foreground text-center"
                    colspan="7"
                    hlmTd
                  >
                    {{ t('tools.agent.NoUsage') }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class AgentUsageComponent {
  // injections
  private readonly api = injectAgentManagerApi();
  protected readonly formatNumber = injectAgentNumberFormat();

  // inputs
  readonly agentId = input.required<string>();
  /** A new value asks the figures again. */
  readonly revision = input(0);

  // state
  private readonly period = defaultUsagePeriod(new Date());
  protected readonly from = signal<string | null>(this.period.from);
  protected readonly to = signal<string | null>(this.period.to);
  protected readonly bounds = computed(() => usagePeriodBounds(this.from(), this.to()));
  private readonly usage = rxResource({
    params: () => {
      const bounds = this.bounds();

      return bounds ? { ...bounds, id: this.agentId(), revision: this.revision() } : undefined;
    },
    stream: ({ params }) => this.api.getUsage(params.id, params.from, params.to),
  });
  protected readonly figures = computed(() => (this.usage.hasValue() ? this.usage.value() : null));
  protected readonly consumed = computed(() =>
    Math.min(this.figures()?.monthTokens ?? 0, this.figures()?.monthlyTokenLimit ?? 0),
  );

  protected duration(milliseconds: number | null | undefined): string {
    return milliseconds === null || milliseconds === undefined
      ? '—'
      : `${this.formatNumber(milliseconds)} ms`;
  }
}
