import { Component, computed, input } from '@angular/core';

/**
 * Minimal SVG circular progress indicator — no `<au-progress-arc>` equivalent
 * exists yet in `@aurora/components` (inventoried, see design D8 open
 * question). Implemented locally; a candidate for extraction to `@aurora` if
 * a second consumer appears.
 */
@Component({
  selector: 'production-planning-progress-arc',
  host: { class: 'inline-flex' },
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 36 36"
      class="-rotate-90"
    >
      <circle
        cx="18"
        cy="18"
        r="16"
        fill="none"
        class="stroke-muted"
        stroke-width="3"
      />
      <circle
        cx="18"
        cy="18"
        r="16"
        fill="none"
        class="stroke-primary transition-[stroke-dashoffset] duration-300"
        stroke-width="3"
        stroke-linecap="round"
        [attr.stroke-dasharray]="circumference"
        [attr.stroke-dashoffset]="dashOffset()"
      />
      <text
        x="18"
        y="19"
        text-anchor="middle"
        dominant-baseline="middle"
        class="fill-foreground rotate-90"
        [attr.font-size]="fontSize()"
        style="transform-origin: 18px 18px"
      >
        {{ value() }}%
      </text>
    </svg>
  `,
})
export class ProgressArc {
  readonly value = input.required<number>();
  readonly size = input(56);
  readonly fontSize = input(10);

  protected readonly circumference = 2 * Math.PI * 16;

  protected readonly dashOffset = computed(() => {
    const clamped = Math.min(100, Math.max(0, this.value()));
    return this.circumference * (1 - clamped / 100);
  });
}
