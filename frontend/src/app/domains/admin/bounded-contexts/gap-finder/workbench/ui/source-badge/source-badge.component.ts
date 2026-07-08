/**
 * `SourceBadge` — "FMP · <timestamp>" (spec `report-verdict-header`, "Header shows engine version
 * and source badge from fullReport appendix"; design.md technical check 3). The provider label is
 * the static "FMP" (the only `ProfileProvider` today) — an honest partial readout, not fabricated.
 * The timestamp falls back to `study.createdAt` when `fullReport.appendix.generated_at` is absent.
 */
import { Component, computed, input } from '@angular/core';
import { formatEsTimestamp } from '../nullable-value/es-timestamp-format';

@Component({
  selector: 'au-source-badge',
  host: { class: 'inline-flex' },
  template: `
    <span class="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 font-mono text-xs">
      {{ label() }}
    </span>
  `,
})
export class SourceBadge {
  readonly provider = input('FMP');
  /** `fullReport.appendix.generated_at`, or `null` to fall back to `fallbackTimestamp`. */
  readonly timestamp = input<string | null>(null);
  /** `study.createdAt` — used when `timestamp` (the appendix's `generated_at`) is absent. */
  readonly fallbackTimestamp = input<string | null>(null);

  protected readonly label = computed(() => {
    const formatted = formatEsTimestamp(this.timestamp() ?? this.fallbackTimestamp());
    return formatted === null ? this.provider() : `${this.provider()} · ${formatted}`;
  });
}
