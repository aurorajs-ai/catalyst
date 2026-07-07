/**
 * "Sin dato" chip presentation helper (design.md Decision 3: "«Sin dato» es estado de primera
 * clase"). Any metric that can legitimately be `null` (no data for that bucket/subperiod) renders
 * through this component so it NEVER collapses into a misleading zero or empty cell. Purely
 * presentational — no data-access, reusable across every future workbench view.
 */
import { Component, computed, input } from '@angular/core';
import { formatEsNumber } from './es-number-format';

@Component({
  selector: 'au-nullable-value',
  template: `
    @if (value() === null) {
      <span
        class="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 font-mono text-xs"
      >
        {{ noDataLabel() }}
      </span>
    } @else {
      <span class="font-mono">{{ formatted() }}</span>
    }
  `,
})
export class NullableValue {
  readonly value = input.required<number | null>();
  readonly suffix = input<string>('');
  readonly digits = input<number>(1);
  // `input()` with a Spanish default (not `*transloco`) — this component is generic/reusable and
  // has no data-access; callers within a `*transloco`-wrapped page override with the translated
  // string (see `WorkbenchPageShell`'s established pattern for the same reasoning).
  readonly noDataLabel = input('— sin dato');

  protected readonly formatted = computed(() => {
    const value = this.value();
    if (value === null) return '';
    return `${formatEsNumber(value, this.digits())}${this.suffix()}`;
  });
}
