/**
 * DecisionFlow — the V5 card XL (design D7, spec `decisions-view` "DecisionFlow gates
 * confirmation per outcome branch"): context header (study data + live price, pre-formatted by
 * the page), three mutually exclusive outcome button-cards (Descartar / Esperar / Entrar — the
 * Entrar label in green; the selected card highlighted with `bg-muted` + `border-ring`), one
 * inline panel per branch, and a single Confirmar gated per branch:
 *
 * - comment: ALWAYS mandatory (BR-GAPFINDER-001 — cited, enforced server-side by @ApplySchema).
 * - Descartar: discard category (six schema values).
 * - Esperar: waitKind; VALUATION needs a valid range (low < high), TIMING a timing rationale.
 * - Entrar: entry price > 0 and quantity > 0; kill criteria pass to automatic surveillance.
 *
 * Dumb regarding data (design D7): emits ONE `DecisionFlowPayload` on confirm — the PAGE owns
 * studyId/companyId, the `gapFinderRecordDecision` call and the snapshot refresh. Note
 * `priceAtDecision` is NOT here: the backend resolves it server-side from the live source
 * (design D5) — the flow never sends a price for the decision itself.
 */
import { Component, computed, input, output, signal } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  GapFinderDecisionDiscardCategoryEnum,
  GapFinderDecisionOutcomeEnum,
  GapFinderDecisionWaitKindEnum,
  type GapFinderRecordDecisionInput,
} from '@src/src/app/aurora.types';
import { InterestRangeInput, type InterestRange } from './interest-range-input.component';
import { KillCriteriaEditor, type KillCriterionRow } from './kill-criteria-editor.component';

/** The single record payload minus the route-owned anchors (the page adds studyId/companyId). */
export type DecisionFlowPayload = Omit<GapFinderRecordDecisionInput, 'studyId' | 'companyId'>;

/** Pre-formatted context strings for the header line — the page owns formatting (design D7). */
export interface DecisionFlowContext {
  readonly ticker: string;
  readonly reportDate: string;
  readonly verdict: string;
  readonly fairValueBase: string;
  readonly livePrice: string;
}

/** Schema order (decision.aurora.yaml), NOT alphabetical. */
const DISCARD_CATEGORY_OPTIONS: readonly GapFinderDecisionDiscardCategoryEnum[] = [
  GapFinderDecisionDiscardCategoryEnum.DEBT,
  GapFinderDecisionDiscardCategoryEnum.MOAT,
  GapFinderDecisionDiscardCategoryEnum.VALUATION,
  GapFinderDecisionDiscardCategoryEnum.COMPLEXITY,
  GapFinderDecisionDiscardCategoryEnum.SECTOR,
  GapFinderDecisionDiscardCategoryEnum.OTHER,
];

@Component({
  selector: 'au-decision-flow',
  imports: [
    TranslocoDirective,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmTextareaImports,
    InterestRangeInput,
    KillCriteriaEditor,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <div *transloco="let t; scope: 'gap-finder'">
      <!-- Context header: study data + live price -->
      @if (context(); as ctx) {
        <div class="text-muted-foreground mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span class="text-foreground font-mono text-base font-bold">{{ ctx.ticker }}</span>
          <span>{{ t('gap-finder.decisions.ContextReportDate') }}: {{ ctx.reportDate }}</span>
          <span>{{ ctx.verdict }}</span>
          <span>
            {{ t('gap-finder.decisions.ContextFairValueBase') }}:
            <span class="font-mono">{{ ctx.fairValueBase }}</span>
          </span>
          <span>
            {{ t('gap-finder.decisions.ContextLivePrice') }}:
            <span class="text-foreground font-mono font-semibold">{{ ctx.livePrice }}</span>
          </span>
        </div>
      }

      <!-- The three exclusive outcome cards -->
      <div
        role="radiogroup"
        class="grid gap-3 sm:grid-cols-3"
        [attr.aria-label]="t('gap-finder.decisions.OutcomeGroupLabel')"
      >
        @for (option of outcomeOptions; track option) {
          <button
            data-testid="outcome-card"
            role="radio"
            type="button"
            class="rounded-lg border p-4 text-left transition-colors"
            [attr.aria-checked]="outcome() === option"
            [class.bg-muted]="outcome() === option"
            [class.border-ring]="outcome() === option"
            [class.border-border]="outcome() !== option"
            (click)="selectOutcome(option)"
          >
            <span
              class="block text-sm font-semibold"
              [class.text-success]="option === 'ENTER'"
            >
              {{ t('gap-finder.decisions.Outcome.' + option) }}
            </span>
            <span class="text-muted-foreground mt-1 block text-xs">
              {{ t('gap-finder.decisions.OutcomeHint.' + option) }}
            </span>
          </button>
        }
      </div>

      <!-- Branch panel -->
      @if (outcome(); as selected) {
        <div class="border-border mt-4 rounded-lg border p-4">
          <!-- Comment: ALWAYS mandatory (BR-GAPFINDER-001) -->
          <div class="grid gap-1.5">
            <label
              hlmLabel
              for="decision-comment"
            >
              {{ t('gap-finder.decisions.CommentLabel') }}
              <span
                aria-hidden="true"
                class="text-muted-foreground/70 align-top text-xs"
              >
                *
              </span>
            </label>
            <textarea
              id="decision-comment"
              aria-required="true"
              [placeholder]="t('gap-finder.decisions.CommentPlaceholder')"
              [value]="comment()"
              hlmTextarea
              (input)="onCommentChange(textareaValueOf($event))"
            ></textarea>
          </div>

          <div class="mt-3 grid gap-1.5">
            <label
              hlmLabel
              for="decision-own-thesis"
            >
              {{ t('gap-finder.decisions.OwnThesisLabel') }}
            </label>
            <textarea
              id="decision-own-thesis"
              [placeholder]="t('gap-finder.decisions.OwnThesisPlaceholder')"
              [value]="ownThesis()"
              hlmTextarea
              (input)="onOwnThesisChange(textareaValueOf($event))"
            ></textarea>
          </div>

          @switch (selected) {
            @case ('DISCARD') {
              <div class="mt-3 grid gap-1.5">
                <label
                  hlmLabel
                  for="discard-category"
                >
                  {{ t('gap-finder.decisions.DiscardCategoryLabel') }}
                  <span
                    aria-hidden="true"
                    class="text-muted-foreground/70 align-top text-xs"
                  >
                    *
                  </span>
                </label>
                <hlm-select
                  [value]="discardCategory()"
                  (valueChange)="onDiscardCategoryChange($event ?? null)"
                >
                  <hlm-select-trigger
                    aria-required="true"
                    class="w-full sm:w-72"
                    buttonId="discard-category"
                  >
                    <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
                    <ng-template
                      hlmSelectValueTemplate
                      let-value
                    >
                      {{ t('gap-finder.decisions.DiscardCategoryOptions.' + value) }}
                    </ng-template>
                  </hlm-select-trigger>
                  <hlm-select-content *hlmSelectPortal>
                    @for (option of discardCategoryOptions; track option) {
                      <hlm-select-item [value]="option">
                        {{ t('gap-finder.decisions.DiscardCategoryOptions.' + option) }}
                      </hlm-select-item>
                    }
                  </hlm-select-content>
                </hlm-select>
              </div>
            }
            @case ('WAIT') {
              <div class="mt-3 grid gap-3">
                <div class="grid gap-1.5">
                  <label
                    hlmLabel
                    for="wait-kind"
                  >
                    {{ t('gap-finder.decisions.WaitKindLabel') }}
                    <span
                      aria-hidden="true"
                      class="text-muted-foreground/70 align-top text-xs"
                    >
                      *
                    </span>
                  </label>
                  <hlm-select
                    [value]="waitKind()"
                    (valueChange)="onWaitKindChange($event ?? null)"
                  >
                    <hlm-select-trigger
                      aria-required="true"
                      class="w-full sm:w-72"
                      buttonId="wait-kind"
                    >
                      <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
                      <ng-template
                        hlmSelectValueTemplate
                        let-value
                      >
                        {{ t('gap-finder.decisions.WaitKindOptions.' + value) }}
                      </ng-template>
                    </hlm-select-trigger>
                    <hlm-select-content *hlmSelectPortal>
                      @for (option of waitKindOptions; track option) {
                        <hlm-select-item [value]="option">
                          {{ t('gap-finder.decisions.WaitKindOptions.' + option) }}
                        </hlm-select-item>
                      }
                    </hlm-select-content>
                  </hlm-select>
                </div>

                @if (waitKind() === 'VALUATION') {
                  <au-interest-range-input
                    [low]="rangeLow()"
                    [high]="rangeHigh()"
                    (rangeChange)="onRangeChange($event)"
                  />
                }
                @if (waitKind() === 'TIMING') {
                  <div class="grid gap-1.5">
                    <label
                      hlmLabel
                      for="wait-notes"
                    >
                      {{ t('gap-finder.decisions.TimingRationaleLabel') }}
                      <span
                        aria-hidden="true"
                        class="text-muted-foreground/70 align-top text-xs"
                      >
                        *
                      </span>
                    </label>
                    <textarea
                      id="wait-notes"
                      aria-required="true"
                      [placeholder]="t('gap-finder.decisions.TimingRationalePlaceholder')"
                      [value]="notes()"
                      hlmTextarea
                      (input)="onNotesChange(textareaValueOf($event))"
                    ></textarea>
                  </div>
                }

                <div class="grid gap-1.5">
                  <label
                    hlmLabel
                    for="next-earnings"
                  >
                    {{ t('gap-finder.decisions.NextEarningsLabel') }}
                  </label>
                  <input
                    id="next-earnings"
                    type="date"
                    class="w-full font-mono sm:w-52"
                    [value]="nextEarnings() ?? ''"
                    hlmInput
                    (input)="onNextEarningsChange(inputValueOf($event) || null)"
                  />
                </div>

                <au-kill-criteria-editor
                  [rows]="killCriteria()"
                  (rowsChange)="onKillCriteriaChange($event)"
                />
              </div>
            }
            @case ('ENTER') {
              <div class="mt-3 grid gap-3">
                <div class="grid grid-cols-2 gap-3">
                  <div class="grid gap-1.5">
                    <label
                      hlmLabel
                      for="entry-price"
                    >
                      {{ t('gap-finder.decisions.EntryPriceLabel') }}
                      <span
                        aria-hidden="true"
                        class="text-muted-foreground/70 align-top text-xs"
                      >
                        *
                      </span>
                    </label>
                    <input
                      id="entry-price"
                      aria-required="true"
                      type="number"
                      class="font-mono"
                      [value]="entryPrice() ?? ''"
                      hlmInput
                      inputmode="decimal"
                      min="0"
                      step="0.01"
                      (input)="onEntryPriceChange(numberValueOf($event))"
                    />
                  </div>
                  <div class="grid gap-1.5">
                    <label
                      hlmLabel
                      for="entry-quantity"
                    >
                      {{ t('gap-finder.decisions.QuantityLabel') }}
                      <span
                        aria-hidden="true"
                        class="text-muted-foreground/70 align-top text-xs"
                      >
                        *
                      </span>
                    </label>
                    <input
                      id="entry-quantity"
                      aria-required="true"
                      type="number"
                      class="font-mono"
                      [value]="quantity() ?? ''"
                      hlmInput
                      inputmode="decimal"
                      min="0"
                      step="1"
                      (input)="onQuantityChange(numberValueOf($event))"
                    />
                  </div>
                </div>

                <div class="grid gap-1.5">
                  <label
                    hlmLabel
                    for="benchmark-sector"
                  >
                    {{ t('gap-finder.decisions.BenchmarkSectorLabel') }}
                  </label>
                  <input
                    id="benchmark-sector"
                    type="text"
                    class="w-full font-mono uppercase sm:w-40"
                    [placeholder]="t('gap-finder.decisions.BenchmarkSectorPlaceholder')"
                    [value]="benchmarkSector()"
                    hlmInput
                    (input)="onBenchmarkSectorChange(inputValueOf($event))"
                  />
                  <p class="text-muted-foreground text-xs">
                    {{ t('gap-finder.decisions.BenchmarkMarketNote') }}
                  </p>
                </div>

                <au-kill-criteria-editor
                  [rows]="killCriteria()"
                  (rowsChange)="onKillCriteriaChange($event)"
                />
                <p class="text-muted-foreground text-xs">
                  {{ t('gap-finder.decisions.KillCriteriaSurveillanceNote') }}
                </p>
              </div>
            }
          }

          <div class="mt-4 flex justify-end gap-2">
            <button
              data-testid="decision-confirm"
              type="button"
              [disabled]="!canConfirm() || submitting()"
              hlmBtn
              (click)="onConfirm()"
            >
              {{ t('gap-finder.decisions.Confirm') }}
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class DecisionFlow {
  /** Pre-formatted study context for the header (null hides the header line). */
  readonly context = input<DecisionFlowContext | null>(null);
  /** Disables Confirmar while the page's mutation is in flight. */
  readonly submitting = input(false);

  readonly confirmDecision = output<DecisionFlowPayload>();

  protected readonly outcomeOptions: readonly GapFinderDecisionOutcomeEnum[] = [
    GapFinderDecisionOutcomeEnum.DISCARD,
    GapFinderDecisionOutcomeEnum.WAIT,
    GapFinderDecisionOutcomeEnum.ENTER,
  ];
  protected readonly discardCategoryOptions = DISCARD_CATEGORY_OPTIONS;
  protected readonly waitKindOptions: readonly GapFinderDecisionWaitKindEnum[] = [
    GapFinderDecisionWaitKindEnum.VALUATION,
    GapFinderDecisionWaitKindEnum.TIMING,
  ];

  // branch state
  protected readonly outcome = signal<GapFinderDecisionOutcomeEnum | null>(null);
  protected readonly comment = signal('');
  protected readonly ownThesis = signal('');
  protected readonly discardCategory = signal<GapFinderDecisionDiscardCategoryEnum | null>(null);
  protected readonly waitKind = signal<GapFinderDecisionWaitKindEnum | null>(null);
  protected readonly rangeLow = signal<number | null>(null);
  protected readonly rangeHigh = signal<number | null>(null);
  protected readonly notes = signal('');
  protected readonly nextEarnings = signal<string | null>(null);
  protected readonly entryPrice = signal<number | null>(null);
  protected readonly quantity = signal<number | null>(null);
  protected readonly benchmarkSector = signal('');
  protected readonly killCriteria = signal<KillCriterionRow[]>([]);

  /** The per-branch Confirmar gate (spec `decisions-view`). */
  protected readonly canConfirm = computed(() => {
    if (this.comment().trim().length === 0) return false;

    switch (this.outcome()) {
      case GapFinderDecisionOutcomeEnum.DISCARD:
        return this.discardCategory() !== null;

      case GapFinderDecisionOutcomeEnum.WAIT: {
        const kind = this.waitKind();
        if (kind === GapFinderDecisionWaitKindEnum.VALUATION) {
          const low = this.rangeLow();
          const high = this.rangeHigh();
          return low !== null && high !== null && low < high;
        }
        if (kind === GapFinderDecisionWaitKindEnum.TIMING) {
          return this.notes().trim().length > 0;
        }
        return false;
      }

      case GapFinderDecisionOutcomeEnum.ENTER: {
        const price = this.entryPrice();
        const quantity = this.quantity();
        return price !== null && price > 0 && quantity !== null && quantity > 0;
      }

      default:
        return false;
    }
  });

  selectOutcome(outcome: GapFinderDecisionOutcomeEnum): void {
    this.outcome.set(outcome);
  }

  onCommentChange(value: string): void {
    this.comment.set(value);
  }

  onOwnThesisChange(value: string): void {
    this.ownThesis.set(value);
  }

  onDiscardCategoryChange(value: GapFinderDecisionDiscardCategoryEnum | null): void {
    this.discardCategory.set(value);
  }

  onWaitKindChange(value: GapFinderDecisionWaitKindEnum | null): void {
    this.waitKind.set(value);
  }

  onRangeChange(range: InterestRange): void {
    this.rangeLow.set(range.low);
    this.rangeHigh.set(range.high);
  }

  onNotesChange(value: string): void {
    this.notes.set(value);
  }

  onNextEarningsChange(value: string | null): void {
    this.nextEarnings.set(value);
  }

  onEntryPriceChange(value: number | null): void {
    this.entryPrice.set(value);
  }

  onQuantityChange(value: number | null): void {
    this.quantity.set(value);
  }

  onBenchmarkSectorChange(value: string): void {
    this.benchmarkSector.set(value);
  }

  onKillCriteriaChange(rows: KillCriterionRow[]): void {
    this.killCriteria.set(rows);
  }

  /** Guarded emit — invoking Confirmar while the gate is unmet is a no-op. */
  onConfirm(): void {
    const outcome = this.outcome();
    if (!this.canConfirm() || outcome === null) return;

    this.confirmDecision.emit(this.buildPayload(outcome));
  }

  private buildPayload(outcome: GapFinderDecisionOutcomeEnum): DecisionFlowPayload {
    const killCriteria = this.killCriteria();
    const base: DecisionFlowPayload = {
      outcome,
      comment: this.comment().trim(),
      ownThesis: this.ownThesis().trim() || null,
      killCriteria: killCriteria.length > 0 ? killCriteria : null,
    };

    switch (outcome) {
      case GapFinderDecisionOutcomeEnum.DISCARD:
        return { ...base, discardCategory: this.discardCategory() };

      case GapFinderDecisionOutcomeEnum.WAIT: {
        const isValuation = this.waitKind() === GapFinderDecisionWaitKindEnum.VALUATION;
        return {
          ...base,
          waitKind: this.waitKind(),
          interestPriceLow: isValuation ? this.rangeLow() : null,
          interestPriceHigh: isValuation ? this.rangeHigh() : null,
          nextEarnings: this.nextEarnings(),
          notes: this.notes().trim() || null,
        };
      }

      case GapFinderDecisionOutcomeEnum.ENTER:
      default:
        return {
          ...base,
          entryPrice: this.entryPrice(),
          quantity: this.quantity(),
          benchmarkSector: this.benchmarkSector().trim().toUpperCase() || null,
          // benchmarkMarket omitted — the backend defaults it to 'SPY' (design D5).
        };
    }
  }

  protected textareaValueOf(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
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
}
