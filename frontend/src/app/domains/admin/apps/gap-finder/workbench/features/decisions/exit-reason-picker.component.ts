/**
 * ExitReasonPicker — inline close-position panel for the V5 positions table (design D6/D7, spec
 * `decisions-view` "Exit reasons render six options"). Offers ALL SIX schema exit reasons (the
 * mockup shows five — THE SCHEMA WINS) plus the exit price; Confirmar is gated until a reason
 * AND a price > 0 are set — and, for KILL_CRITERION, until the criterion is named (the backend
 * rejects that reason without it). Dumb: emits the close payload; the PAGE owns the
 * `gapFinderClosePosition` call and the snapshot refresh.
 */
import { Component, computed, input, output, signal } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmRadioGroupImports } from '@spartan-ng/helm/radio-group';
import { GapFinderPositionExitReasonEnum } from '@src/src/app/aurora.types';

export interface ClosePositionPayload {
  readonly exitReason: GapFinderPositionExitReasonEnum;
  readonly exitPrice: number;
  readonly exitKillCriterion: string | null;
}

/** Schema order (position.aurora.yaml) — all SIX values (design D6). */
export const EXIT_REASON_OPTIONS: readonly GapFinderPositionExitReasonEnum[] = [
  GapFinderPositionExitReasonEnum.THESIS_FULFILLED,
  GapFinderPositionExitReasonEnum.KILL_CRITERION,
  GapFinderPositionExitReasonEnum.STOP,
  GapFinderPositionExitReasonEnum.BETTER_OPPORTUNITY,
  GapFinderPositionExitReasonEnum.MISTAKE_ADMITTED,
  GapFinderPositionExitReasonEnum.LIQUIDITY_NEED,
];

@Component({
  selector: 'au-exit-reason-picker',
  imports: [
    TranslocoDirective,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmRadioGroupImports,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <div *transloco="let t; scope: 'gap-finder'">
      <p class="mb-2 text-sm font-medium">
        {{ t('gap-finder.decisions.CloseTitle') }}
        @if (ticker()) {
          ·
          <span class="font-mono">{{ ticker() }}</span>
        }
      </p>

      <hlm-radio-group
        class="grid gap-1.5"
        [value]="reason()"
        (valueChange)="onReasonChange($event ?? null)"
      >
        @for (option of exitReasonOptions; track option) {
          <label
            data-testid="exit-reason-option"
            class="flex items-center gap-2 text-sm"
            hlmLabel
          >
            <hlm-radio [value]="option" />
            {{ t('gap-finder.decisions.ExitReasonOptions.' + option) }}
          </label>
        }
      </hlm-radio-group>

      @if (reason() === killCriterionReason) {
        <div class="mt-3 grid gap-1.5">
          <label
            hlmLabel
            for="exit-kill-criterion"
          >
            {{ t('gap-finder.decisions.ExitKillCriterionLabel') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="exit-kill-criterion"
            aria-required="true"
            type="text"
            [placeholder]="t('gap-finder.decisions.ExitKillCriterionPlaceholder')"
            [value]="killCriterion()"
            hlmInput
            (input)="onKillCriterionChange(inputValueOf($event))"
          />
        </div>
      }

      <div class="mt-3 grid gap-1.5">
        <label
          hlmLabel
          for="exit-price"
        >
          {{ t('gap-finder.decisions.ExitPriceLabel') }}
          <span
            aria-hidden="true"
            class="text-muted-foreground/70 align-top text-xs"
          >
            *
          </span>
        </label>
        <input
          id="exit-price"
          aria-required="true"
          type="number"
          class="w-full font-mono sm:w-40"
          [value]="exitPrice() ?? ''"
          hlmInput
          inputmode="decimal"
          min="0"
          step="0.01"
          (input)="onExitPriceChange(numberValueOf($event))"
        />
      </div>

      <div class="mt-4 flex justify-end gap-2">
        <button
          type="button"
          hlmBtn
          variant="outline"
          size="sm"
          (click)="onCancel()"
        >
          {{ t('gap-finder.decisions.CloseCancel') }}
        </button>
        <button
          data-testid="close-confirm"
          type="button"
          [disabled]="!canConfirm() || submitting()"
          hlmBtn
          size="sm"
          (click)="onConfirm()"
        >
          {{ t('gap-finder.decisions.CloseConfirm') }}
        </button>
      </div>
    </div>
  `,
})
export class ExitReasonPicker {
  /** Ticker of the position being closed — context in the panel title. */
  readonly ticker = input('');
  /** Disables Confirmar while the page's mutation is in flight. */
  readonly submitting = input(false);

  readonly confirmClose = output<ClosePositionPayload>();
  readonly cancelClose = output<void>();

  protected readonly exitReasonOptions = EXIT_REASON_OPTIONS;
  protected readonly killCriterionReason = GapFinderPositionExitReasonEnum.KILL_CRITERION;

  protected readonly reason = signal<GapFinderPositionExitReasonEnum | null>(null);
  protected readonly exitPrice = signal<number | null>(null);
  protected readonly killCriterion = signal('');

  /** Reason + price > 0; KILL_CRITERION additionally requires naming the criterion (design D6). */
  protected readonly canConfirm = computed(() => {
    const reason = this.reason();
    const price = this.exitPrice();
    if (reason === null || price === null || price <= 0) return false;
    if (reason === GapFinderPositionExitReasonEnum.KILL_CRITERION) {
      return this.killCriterion().trim().length > 0;
    }
    return true;
  });

  onReasonChange(value: GapFinderPositionExitReasonEnum | null): void {
    this.reason.set(value);
  }

  onExitPriceChange(value: number | null): void {
    this.exitPrice.set(value);
  }

  onKillCriterionChange(value: string): void {
    this.killCriterion.set(value);
  }

  /** Guarded emit — invoking Confirmar while the gate is unmet is a no-op. */
  onConfirm(): void {
    const reason = this.reason();
    const price = this.exitPrice();
    if (!this.canConfirm() || reason === null || price === null) return;

    this.confirmClose.emit({
      exitReason: reason,
      exitPrice: price,
      exitKillCriterion:
        reason === GapFinderPositionExitReasonEnum.KILL_CRITERION
          ? this.killCriterion().trim()
          : null,
    });
    this.reset();
  }

  onCancel(): void {
    this.reset();
    this.cancelClose.emit();
  }

  protected inputValueOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected numberValueOf(event: Event): number | null {
    const raw = (event.target as HTMLInputElement).value;
    if (raw === '') return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }

  private reset(): void {
    this.reason.set(null);
    this.exitPrice.set(null);
    this.killCriterion.set('');
  }
}
