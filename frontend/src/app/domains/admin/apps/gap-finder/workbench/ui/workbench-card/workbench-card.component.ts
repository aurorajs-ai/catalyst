/**
 * Reusable card chrome for workbench views (design.md "Composición de widgets" / "Tarjetas":
 * `border-radius: var(--radius-xl)` + hairline ring `color-mix(in oklch, var(--foreground) 10%,
 * transparent)` + `var(--shadow-xs)` — all three already the `HlmCard` default, so this component
 * adds no chrome of its own beyond composing the standard Helm card parts).
 *
 * Pattern-setter for the V9 fidelity pass (gap #1): every workbench block (monotonicity chart,
 * spread-by-subperiod, engine-version comparison, and the 8 other planned workbench views) wraps
 * its content in this card instead of rendering on the bare page background. The header covers the
 * design's four header slots:
 *  - a required heading, rendered as a real `<h3>` (a11y — card headers are real headings)
 *  - an optional badge INLINE next to the title (`badgeLabel` + `badgeTone`)
 *  - an optional subtitle line under the title (`subtitle`)
 *  - an optional mono metadata line pinned top-right inside the card (`metadata`, e.g.
 *    "engine v1.3 · n = 240 · 2016–2026")
 *
 * Dumb by design: no `TranslocoService`, no data-access — callers already resolve translated
 * strings and pass them in, mirroring `WorkbenchPageShell`'s established convention.
 */
import { Component, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmCardImports } from '@spartan-ng/helm/card';

export const WORKBENCH_CARD_BADGE_TONE = {
  SUCCESS: 'success',
  DESTRUCTIVE: 'destructive',
  OUTLINE: 'outline',
} as const;

export type WorkbenchCardBadgeTone =
  (typeof WORKBENCH_CARD_BADGE_TONE)[keyof typeof WORKBENCH_CARD_BADGE_TONE];

@Component({
  selector: 'au-workbench-card',
  imports: [HlmCardImports, HlmBadgeImports],
  host: { class: 'block' },
  template: `
    <div hlmCard>
      <div
        class="flex flex-row items-start justify-between gap-4"
        hlmCardHeader
      >
        <div>
          <div class="flex items-center gap-2">
            <h3 hlmCardTitle>{{ heading() }}</h3>
            @if (badgeLabel(); as label) {
              @switch (badgeTone()) {
                @case ('success') {
                  <span
                    class="bg-success/10 text-success dark:bg-success/20 border-transparent"
                    hlmBadge
                  >
                    {{ label }}
                  </span>
                }
                @case ('destructive') {
                  <span
                    hlmBadge
                    variant="destructive"
                  >
                    {{ label }}
                  </span>
                }
                @default {
                  <span
                    hlmBadge
                    variant="outline"
                  >
                    {{ label }}
                  </span>
                }
              }
            }
          </div>
          @if (subtitle(); as text) {
            <p hlmCardDescription>{{ text }}</p>
          }
        </div>
        @if (metadata(); as text) {
          <p class="text-muted-foreground shrink-0 text-right font-mono text-xs">{{ text }}</p>
        }
      </div>
      <div hlmCardContent>
        <ng-content />
      </div>
    </div>
  `,
})
export class WorkbenchCard {
  readonly heading = input.required<string>();
  readonly subtitle = input<string | null>(null);
  readonly badgeLabel = input<string | null>(null);
  readonly badgeTone = input<WorkbenchCardBadgeTone>(WORKBENCH_CARD_BADGE_TONE.OUTLINE);
  readonly metadata = input<string | null>(null);
}
