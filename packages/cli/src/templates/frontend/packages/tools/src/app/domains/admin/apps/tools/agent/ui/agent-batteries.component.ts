import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrentAccountService, StatusBadge, type StatusColorMap } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideChartColumn, lucidePlay } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { interval } from 'rxjs';
import {
  injectAgentManagerApi,
  type AgentBatteryRun,
  type AgentMajor,
} from '../data-access/agent-manager.fetcher';
import { AgentBatteryComparisonComponent } from './agent-battery-comparison.component';
import { AgentBatteryStartDialogComponent } from './agent-battery-start-dialog.component';

export const BATTERY_POLL_MS = 3_000;

const UNFINISHED = new Set(['PENDING', 'RUNNING']);

/** The batteries of one major version: start one, follow it and read its result. */
@Component({
  selector: 'au-agent-batteries',
  imports: [
    DatePipe,
    TranslocoDirective,
    NgIcon,
    StatusBadge,
    HlmButtonImports,
    HlmSpinnerImports,
    HlmTableImports,
    AgentBatteryComparisonComponent,
    AgentBatteryStartDialogComponent,
  ],
  providers: [
    provideTranslocoScope('tools'),
    provideIcons({ lucideArrowLeft, lucideChartColumn, lucidePlay }),
  ],
  host: { class: 'block' },
  template: `
    <section
      *transloco="let t; scope: 'tools'"
      class="space-y-3"
    >
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 class="font-semibold">{{ t('tools.agent.Batteries') }}</h3>
          <p class="text-muted-foreground text-sm">{{ t('tools.agent.BatteriesDescription') }}</p>
        </div>
        @if (opened()) {
          <button
            type="button"
            hlmBtn
            size="sm"
            variant="outline"
            (click)="openId.set(null)"
          >
            <ng-icon name="lucideArrowLeft" />
            {{ t('tools.agent.BackToBatteries') }}
          </button>
        } @else if (canStart() && caseCount()) {
          <button
            type="button"
            [disabled]="candidates().length === 0"
            hlmBtn
            size="sm"
            (click)="openStart()"
          >
            <ng-icon name="lucidePlay" />
            {{ t('tools.agent.StartBattery') }}
          </button>
        }
      </div>

      @if (canStart() && !opened()) {
        @if (caseCount() === 0) {
          <p class="text-muted-foreground text-sm">{{ t('tools.agent.NoCasesToRun') }}</p>
        } @else if (versions.hasValue() && candidates().length === 0) {
          <p class="text-muted-foreground text-sm">{{ t('tools.agent.NoCandidate') }}</p>
        }
      }

      @if (opened(); as battery) {
        <au-agent-battery-comparison
          [batteryRun]="battery"
          [listKeys]="listKeys()"
          [versionLabels]="versionLabels()"
        />
      } @else if (runs.isLoading() && !runs.hasValue()) {
        <div class="flex justify-center py-6">
          <hlm-spinner [aria-label]="t('tools.agent.Loading')" />
        </div>
      } @else {
        <div
          class="rounded-md border"
          hlmTableContainer
        >
          <table hlmTable>
            <thead hlmTHead>
              <tr hlmTr>
                <th hlmTh>{{ t('tools.agent.Date') }}</th>
                <th hlmTh>{{ t('tools.agent.Candidate') }}</th>
                <th hlmTh>{{ t('tools.agent.ComparedWith') }}</th>
                <th hlmTh>{{ t('tools.agent.Repetitions') }}</th>
                <th hlmTh>{{ t('tools.agent.Status') }}</th>
                <th hlmTh>{{ t('tools.agent.Verdict') }}</th>
                <th hlmTh>{{ t('tools.agent.StartedBy') }}</th>
                <th hlmTh>
                  <span class="sr-only">{{ t('tools.agent.Actions') }}</span>
                </th>
              </tr>
            </thead>
            <tbody hlmTBody>
              @for (battery of rows(); track battery.id) {
                <tr hlmTr>
                  <td hlmTd>{{ battery.createdAt | date: 'dd-MM-yyyy HH:mm' }}</td>
                  <td hlmTd>{{ labelOf(battery.candidateVersionId) }}</td>
                  <td hlmTd>
                    {{
                      battery.activeVersionId
                        ? labelOf(battery.activeVersionId)
                        : t('tools.agent.NoActiveShort')
                    }}
                  </td>
                  <td hlmTd>{{ battery.repetitions }}</td>
                  <td hlmTd>
                    <au-status-badge
                      [colors]="statusColors"
                      [status]="battery.status"
                      prefix="tools.agent.BatteryStatus"
                    />
                  </td>
                  <td hlmTd>
                    @if (battery.hasPassed === true) {
                      {{ t('tools.agent.Passed') }}
                    } @else if (battery.hasPassed === false) {
                      {{ t('tools.agent.NotPassed') }}
                    } @else {
                      —
                    }
                  </td>
                  <td hlmTd>{{ battery.accountUsername ?? t('tools.agent.System') }}</td>
                  <td
                    class="text-right"
                    hlmTd
                  >
                    @if (canReadResults() && battery.status === 'COMPLETED') {
                      <button
                        type="button"
                        [attr.aria-label]="
                          t('tools.agent.ViewResultsOf', {
                            date: battery.createdAt | date: 'dd-MM-yyyy HH:mm',
                          })
                        "
                        hlmBtn
                        size="sm"
                        variant="ghost"
                        (click)="openId.set(battery.id)"
                      >
                        <ng-icon name="lucideChartColumn" />
                        {{ t('tools.agent.ViewResults') }}
                      </button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr hlmTr>
                  <td
                    class="text-muted-foreground text-center"
                    colspan="8"
                    hlmTd
                  >
                    {{ t('tools.agent.NoBatteries') }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <au-agent-battery-start-dialog
        [(open)]="startOpen"
        [candidates]="candidates()"
        [caseCount]="caseCount() ?? 0"
        [hasActive]="hasActive()"
        [labels]="versionLabels()"
        (started)="runs.reload()"
      />
    </section>
  `,
})
export class AgentBatteriesComponent {
  // injections
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();

  // inputs
  readonly major = input.required<AgentMajor>();
  /** Test cases of the major version. Null while unknown: then nobody can be told the cost. */
  readonly caseCount = input.required<number | null>();

  // outputs
  readonly startOpened = output<void>();

  // permissions
  protected readonly canReadVersions = this.permission('tools.agentVersion.get');
  private readonly canStartBattery = this.permission('tools.agentBatteryRun.start');
  protected readonly canReadResults = this.permission('tools.agentBatteryResult.get');
  // The candidate is chosen among the versions.
  protected readonly canStart = computed(() => this.canStartBattery() && this.canReadVersions());

  // state
  protected readonly statusColors: StatusColorMap = {
    PENDING: 'gray',
    RUNNING: 'blue',
    COMPLETED: 'green',
    FAILED: 'red',
  };
  protected readonly runs = rxResource({
    params: () => this.major().id,
    stream: ({ params }) => this.api.getBatteryRuns(params),
  });
  protected readonly rows = computed<AgentBatteryRun[]>(() =>
    this.runs.hasValue() ? this.runs.value() : [],
  );
  protected readonly versions = rxResource({
    params: () => (this.canReadVersions() ? this.major().id : undefined),
    stream: ({ params }) => this.api.getVersions(params),
  });
  private readonly versionRows = computed(() =>
    this.versions.hasValue() ? this.versions.value() : [],
  );
  protected readonly versionLabels = computed<Record<string, string>>(() =>
    Object.fromEntries(
      this.versionRows().map((version) => [version.id, `${this.major().number}.${version.minor}`]),
    ),
  );
  protected readonly candidates = computed(() =>
    this.versionRows().filter((version) => version.status !== 'ACTIVE'),
  );
  protected readonly hasActive = computed(() =>
    this.versionRows().some((version) => version.status === 'ACTIVE'),
  );
  protected readonly listKeys = computed(
    () =>
      (this.major().comparators as { listKeys?: Record<string, string[]> } | null)?.listKeys ?? {},
  );
  protected readonly openId = linkedSignal<string, string | null>({
    source: () => this.major().id,
    computation: () => null,
  });
  protected readonly opened = computed(
    () => this.rows().find((battery) => battery.id === this.openId()) ?? null,
  );
  protected readonly startOpen = signal(false);

  constructor() {
    // The polling of the repo: an interval that rests while the page is hidden.
    const reread = () => {
      if (!document.hidden && this.rows().some((battery) => UNFINISHED.has(battery.status))) {
        this.runs.reload();
      }
    };
    interval(BATTERY_POLL_MS).pipe(takeUntilDestroyed()).subscribe(reread);
    document.addEventListener('visibilitychange', reread);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', reread));
  }

  protected labelOf(versionId: string): string {
    return this.versionLabels()[versionId] ?? '—';
  }

  protected openStart(): void {
    // The number of calls is read from what there is now.
    this.versions.reload();
    this.startOpened.emit();
    this.startOpen.set(true);
  }

  private permission(name: string) {
    return computed(() => this.account.hasPermission(name));
  }
}
