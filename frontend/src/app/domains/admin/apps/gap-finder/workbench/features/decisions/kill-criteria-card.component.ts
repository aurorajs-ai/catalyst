/**
 * Kill-criteria dot list (design D7): one row per evaluated criterion — green dot OK, amber
 * TRIGGERED, neutral for MANUAL/UNMEASURABLE (honest: not evaluated / not measurable) — plus the
 * criterion text. Dumb renderer over the BACKEND's evaluations (design D3 — nothing re-evaluates
 * here); shared by the watchlist cards and the positions table.
 */
import { Component, input } from '@angular/core';
import type { GapFinderKillCriterionEvaluation } from '@src/src/app/aurora.types';
import { deriveKillDotTone } from './decisions.derive';

@Component({
  selector: 'au-kill-criteria-card',
  template: `
    @if (evaluations().length > 0) {
      <ul class="grid gap-1">
        @for (evaluation of evaluations(); track $index) {
          <li
            data-testid="kill-criterion-dot-row"
            class="flex items-center gap-2 text-xs"
          >
            <span
              aria-hidden="true"
              class="size-2 shrink-0 rounded-full"
              [class.bg-success]="tone(evaluation.status) === 'ok'"
              [class.bg-warning]="tone(evaluation.status) === 'triggered'"
              [class.bg-muted-foreground]="tone(evaluation.status) === 'neutral'"
            ></span>
            <span
              class="truncate"
              [class.text-warning]="tone(evaluation.status) === 'triggered'"
              [title]="evaluation.criterion"
            >
              {{ evaluation.criterion }}
            </span>
            <span class="text-muted-foreground ml-auto shrink-0 uppercase">
              {{ statusLabel(evaluation.status) }}
            </span>
          </li>
        }
      </ul>
    } @else {
      <p class="text-muted-foreground text-xs">{{ emptyLabel() }}</p>
    }
  `,
})
export class KillCriteriaCard {
  readonly evaluations = input<readonly GapFinderKillCriterionEvaluation[]>([]);
  /** Translated status labels (OK/TRIGGERED/MANUAL/UNMEASURABLE) — the page owns strings. */
  readonly statusLabels = input<Record<string, string>>({});
  readonly emptyLabel = input('');

  protected tone(status: string): 'ok' | 'triggered' | 'neutral' {
    return deriveKillDotTone(status);
  }

  /** Translated status label, falling back to the raw status when the page passed no label. */
  protected statusLabel(status: string): string {
    const label = this.statusLabels()[status] as string | undefined;
    return label ?? status;
  }
}
