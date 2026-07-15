/**
 * Dumb presentational component: sources table (design D8 mockup) — nombre + tipo, último check,
 * latencia mono, badge de estado con punto de color. Hand-authored `<table hlmTable>` (not
 * `<au-data-table>`): a small, unpaginated, aggregated read-only list — same rationale as
 * `EngineVersionTable`. Entity labels/badge text arrive already translated via `input()` (the
 * page owns strings/derives, design D8); this component only maps `SourceHealth` rows through the
 * pure `health.derive.ts` functions to decide TONE, never text.
 */
import { Component, computed, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmTableImports } from '@spartan-ng/helm/table';
import type { SourceHealth } from '../../data-access/system-health.graphql';
import { formatEsTimestamp } from '../../ui/nullable-value/es-timestamp-format';
import {
  deriveLatencyLabel,
  deriveSourceHealthLabelKey,
  deriveSourceHealthTone,
  deriveSourceType,
  type SourceHealthTone,
} from './health.derive';

export interface SourceColumnLabels {
  source: string;
  type: string;
  lastCheck: string;
  latency: string;
  status: string;
}

interface SourceRowVm {
  code: string;
  typeLabel: string;
  lastCheckLabel: string;
  latencyLabel: string;
  statusLabel: string;
  tone: SourceHealthTone;
}

const DOT_TONE_CLASS: Record<SourceHealthTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
  muted: 'bg-muted-foreground',
};

const BADGE_TONE_CLASS: Record<SourceHealthTone, string> = {
  success: 'bg-success/10 text-success dark:bg-success/20 border-transparent',
  warning: 'bg-warning/10 text-warning dark:bg-warning/20 border-transparent',
  destructive: 'bg-destructive/10 text-destructive dark:bg-destructive/20 border-transparent',
  muted: 'bg-muted text-muted-foreground border-transparent',
};

@Component({
  selector: 'au-sources-table',
  imports: [HlmTableImports, HlmBadgeImports],
  template: `
    @if (sources().length === 0) {
      <p
        data-testid="sources-empty"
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
                {{ columnLabels().source }}
              </th>
              <th
                hlmTh
                scope="col"
              >
                {{ columnLabels().type }}
              </th>
              <th
                hlmTh
                scope="col"
              >
                {{ columnLabels().lastCheck }}
              </th>
              <th
                hlmTh
                scope="col"
              >
                {{ columnLabels().latency }}
              </th>
              <th
                hlmTh
                scope="col"
              >
                {{ columnLabels().status }}
              </th>
            </tr>
          </thead>
          <tbody hlmTBody>
            @for (row of rows(); track row.code) {
              <tr hlmTr>
                <td
                  class="font-medium"
                  hlmTd
                >
                  {{ row.code }}
                </td>
                <td hlmTd>{{ row.typeLabel }}</td>
                <td hlmTd>{{ row.lastCheckLabel }}</td>
                <td
                  class="font-mono"
                  hlmTd
                >
                  {{ row.latencyLabel }}
                </td>
                <td hlmTd>
                  <span
                    [attr.data-testid]="'source-status-' + row.code"
                    class="inline-flex items-center gap-1.5"
                    [class]="badgeClass(row.tone)"
                    hlmBadge
                  >
                    <span
                      class="h-1.5 w-1.5 rounded-full"
                      [class]="dotClass(row.tone)"
                    ></span>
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
export class SourcesTable {
  readonly sources = input.required<SourceHealth[]>();
  readonly columnLabels = input.required<SourceColumnLabels>();
  /** Keyed by `SOURCE_HEALTH_LABEL_KEY` values (StatusHealthy/StatusDegraded/StatusDown/StatusUnknown). */
  readonly statusLabels = input.required<Record<string, string>>();
  /** Keyed by `SOURCE_TYPE` values (FUNDAMENTALS/FX); a raw capability falls through untranslated. */
  readonly typeLabels = input.required<Record<string, string>>();
  readonly noDataLabel = input('— sin dato');
  readonly emptyMessage = input('No hay fuentes registradas.');

  protected readonly rows = computed<SourceRowVm[]>(() =>
    this.sources().map((source) => {
      const tone = deriveSourceHealthTone(source.health, source.isActive);
      const labelKey = deriveSourceHealthLabelKey(source.health, source.isActive);
      const typeKind = deriveSourceType(source.capabilities);
      return {
        code: source.code,
        typeLabel: this.typeLabels()[typeKind] ?? typeKind,
        lastCheckLabel: formatEsTimestamp(source.lastHealthcheck) ?? this.noDataLabel(),
        latencyLabel: deriveLatencyLabel(source.lastLatencyMs, source.health, source.isActive),
        statusLabel: this.statusLabels()[labelKey] ?? labelKey,
        tone,
      };
    }),
  );

  protected dotClass(tone: SourceHealthTone): string {
    return DOT_TONE_CLASS[tone];
  }

  protected badgeClass(tone: SourceHealthTone): string {
    return BADGE_TONE_CLASS[tone];
  }
}
