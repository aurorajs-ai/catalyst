/**
 * Dumb presentational component: crons table (design D8 mockup) — nombre, expresión cron mono,
 * última ejecución, badge de `lastStatus`. Hand-authored `<table hlmTable>` (not
 * `<au-data-table>`) — same rationale as `SourcesTable`/`EngineVersionTable`.
 */
import { Component, computed, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmTableImports } from '@spartan-ng/helm/table';
import type { CronHealth } from '../../data-access/system-health.graphql';
import { formatEsTimestamp } from '../../ui/nullable-value/es-timestamp-format';
import {
  deriveCronStatusLabelKey,
  deriveCronStatusTone,
  type CronStatusTone,
} from './health.derive';

export interface CronColumnLabels {
  cron: string;
  cronExpression: string;
  lastRun: string;
  /** sr-only header for the status-badge column (F9 — was a hardcoded English "Status" string). */
  status: string;
}

interface CronRowVm {
  job: string;
  cronExpression: string;
  lastRunLabel: string;
  statusLabel: string;
  tone: CronStatusTone;
}

const BADGE_TONE_CLASS: Record<CronStatusTone, string> = {
  success: 'bg-success/10 text-success dark:bg-success/20 border-transparent',
  destructive: 'bg-destructive/10 text-destructive dark:bg-destructive/20 border-transparent',
  muted: 'bg-muted text-muted-foreground border-transparent',
};

@Component({
  selector: 'au-crons-table',
  imports: [HlmTableImports, HlmBadgeImports],
  template: `
    @if (crons().length === 0) {
      <p
        data-testid="crons-empty"
        class="text-muted-foreground text-sm"
      >
        {{ emptyMessage() }}
      </p>
    } @else {
      <div
        class="w-full overflow-auto rounded-md border"
        hlmTableContainer
      >
        <table hlmTable>
          <thead hlmTHead>
            <tr hlmTr>
              <th
                hlmTh
                scope="col"
              >
                {{ columnLabels().cron }}
              </th>
              <th
                hlmTh
                scope="col"
              >
                {{ columnLabels().cronExpression }}
              </th>
              <th
                hlmTh
                scope="col"
              >
                {{ columnLabels().lastRun }}
              </th>
              <th
                hlmTh
                scope="col"
              >
                <span class="sr-only">{{ columnLabels().status }}</span>
              </th>
            </tr>
          </thead>
          <tbody hlmTBody>
            @for (row of rows(); track row.job) {
              <tr hlmTr>
                <td
                  class="font-medium"
                  hlmTd
                >
                  {{ row.job }}
                </td>
                <td
                  class="font-mono"
                  hlmTd
                >
                  {{ row.cronExpression }}
                </td>
                <td hlmTd>{{ row.lastRunLabel }}</td>
                <td hlmTd>
                  <span
                    [attr.data-testid]="'cron-status-' + row.job"
                    [class]="badgeClass(row.tone)"
                    hlmBadge
                  >
                    {{ row.statusLabel }}
                  </span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class CronsTable {
  readonly crons = input.required<CronHealth[]>();
  readonly columnLabels = input.required<CronColumnLabels>();
  /** Keyed by `CRON_STATUS_LABEL_KEY` values (CronStatusOk/CronStatusError/CronStatusUnknown). */
  readonly statusLabels = input.required<Record<string, string>>();
  readonly noDataLabel = input('— sin dato');
  readonly emptyMessage = input('No hay crons registrados.');

  protected readonly rows = computed<CronRowVm[]>(() =>
    this.crons().map((cron) => {
      const labelKey = deriveCronStatusLabelKey(cron.lastStatus);
      return {
        job: cron.job,
        cronExpression: cron.cronExpression,
        lastRunLabel: formatEsTimestamp(cron.lastRunAt) ?? this.noDataLabel(),
        statusLabel: this.statusLabels()[labelKey] ?? labelKey,
        tone: deriveCronStatusTone(cron.lastStatus),
      };
    }),
  );

  protected badgeClass(tone: CronStatusTone): string {
    return BADGE_TONE_CLASS[tone];
  }
}
