/**
 * Dumb presentational component: "Cuarentena de ingesta" (design D8) — total pending
 * (`isResolved = false`, BR-005) styled positively when it is a real 0, plus a micro-list of
 * `(ruleViolated, source)` groups with mono counts. Read-only (no resolution actions here).
 */
import { Component, computed, input } from '@angular/core';
import type { QuarantineHealth } from '../../data-access/system-health.graphql';
import { deriveQuarantineTone } from './health.derive';

@Component({
  selector: 'au-quarantine-card',
  template: `
    <p
      data-testid="quarantine-total"
      class="font-mono text-2xl font-semibold"
      [class.text-success]="tone() === 'success'"
      [class.text-warning]="tone() === 'warning'"
    >
      {{ quarantine().total }}
    </p>
    <p class="text-muted-foreground text-xs">{{ totalLabel() }}</p>

    @if (quarantine().groups.length > 0) {
      <ul class="mt-3 space-y-1">
        @for (group of quarantine().groups; track group.ruleViolated + group.source) {
          <li class="flex items-center justify-between text-sm">
            <span>{{ group.ruleViolated }} · {{ group.source }}</span>
            <span class="font-mono">{{ group.count }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class QuarantineCard {
  readonly quarantine = input.required<QuarantineHealth>();
  readonly totalLabel = input('Pendientes de revisión');

  protected readonly tone = computed(() => deriveQuarantineTone(this.quarantine().total));
}
