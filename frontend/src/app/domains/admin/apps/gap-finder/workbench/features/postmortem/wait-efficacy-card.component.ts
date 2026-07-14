/**
 * `WaitEfficacyCard` — eficacia de esperas (design D7, handoff §V6): stat "reachedExecuted/total"
 * + desglose (alcanzada-ejecutada / alcanzada-no-ejecutada (ámbar) / no-alcanzada) + nota franca.
 * Derived from the watchlist-item lifecycle (design D3), never from a persisted `rangeReached`
 * sample. Dumb renderer — no data-access.
 */
import { Component, computed, input } from '@angular/core';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';

export interface WaitEfficacyVm {
  reachedExecuted: number;
  reachedNotExecuted: number;
  notReached: number;
}

@Component({
  selector: 'au-wait-efficacy-card',
  template: `
    <p class="font-mono text-2xl font-semibold">
      {{ formatEsNumber(waitEfficacy().reachedExecuted, 0) }} /
      {{ formatEsNumber(total(), 0) }}
    </p>
    <p class="text-muted-foreground text-xs">{{ statLabel() }}</p>

    <dl class="mt-3 space-y-1 text-xs">
      <div class="flex items-center justify-between">
        <dt class="text-muted-foreground">{{ reachedExecutedLabel() }}</dt>
        <dd class="font-mono">{{ formatEsNumber(waitEfficacy().reachedExecuted, 0) }}</dd>
      </div>
      <div class="flex items-center justify-between">
        <dt class="text-warning">{{ reachedNotExecutedLabel() }}</dt>
        <dd class="text-warning font-mono">
          {{ formatEsNumber(waitEfficacy().reachedNotExecuted, 0) }}
        </dd>
      </div>
      <div class="flex items-center justify-between">
        <dt class="text-muted-foreground">{{ notReachedLabel() }}</dt>
        <dd class="font-mono">{{ formatEsNumber(waitEfficacy().notReached, 0) }}</dd>
      </div>
    </dl>

    @if (waitEfficacy().reachedNotExecuted > 0) {
      <p class="text-muted-foreground mt-2 text-xs">
        {{ frankNote() }}
      </p>
    }
  `,
})
export class WaitEfficacyCard {
  readonly waitEfficacy = input.required<WaitEfficacyVm>();

  readonly statLabel = input('esperas ejecutadas al alcanzarse el rango');
  readonly reachedExecutedLabel = input('Alcanzada y ejecutada');
  readonly reachedNotExecutedLabel = input('Alcanzada, sin ejecutar');
  readonly notReachedLabel = input('No alcanzada');
  readonly frankNoteTemplate = input('{{count}} veces llegó tu precio y no entraste.');

  protected readonly formatEsNumber = formatEsNumber;

  protected readonly total = computed(() => {
    const v = this.waitEfficacy();
    return v.reachedExecuted + v.reachedNotExecuted + v.notReached;
  });

  protected readonly frankNote = computed(() =>
    this.frankNoteTemplate().replace(
      '{{count}}',
      formatEsNumber(this.waitEfficacy().reachedNotExecuted, 0),
    ),
  );
}
