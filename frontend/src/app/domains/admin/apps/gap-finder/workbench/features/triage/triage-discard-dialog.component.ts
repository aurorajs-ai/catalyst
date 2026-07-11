/**
 * Discard-capture dialog for the triage inbox (design.md D4 — a dialog, NOT the mockup's inline
 * row panel: `au-data-table` has no row-expansion slot in use, and dialogs are the established
 * row-action pattern in this app). Category select (MANDATORY, closed 5-value taxonomy) + comment
 * textarea (MANDATORY) + Confirmar gated until BOTH are provided + Cancelar.
 *
 * Dumb regarding data: emits the `{ category, comment }` payload on confirm; the PAGE owns the
 * `gapFinderUpdateInvestmentIdeaById` call (and `discardedAt = now`). The open/close state is also
 * the page's (`[open]` input) — closing via ESC/backdrop maps to `cancel`.
 */
import { Component, computed, input, output, signal } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { GapFinderInvestmentIdeaDiscardCategoryEnum } from '@src/src/app/aurora.types';

export interface TriageDiscardPayload {
  readonly category: GapFinderInvestmentIdeaDiscardCategoryEnum;
  readonly comment: string;
}

/** Declared in the design's narrative order (D1) — NOT `Object.values` (alphabetical). */
const DISCARD_CATEGORY_OPTIONS: readonly GapFinderInvestmentIdeaDiscardCategoryEnum[] = [
  GapFinderInvestmentIdeaDiscardCategoryEnum.TOO_EXPENSIVE,
  GapFinderInvestmentIdeaDiscardCategoryEnum.DONT_UNDERSTAND_BUSINESS,
  GapFinderInvestmentIdeaDiscardCategoryEnum.WEAK_MOAT,
  GapFinderInvestmentIdeaDiscardCategoryEnum.EXCESSIVE_DEBT,
  GapFinderInvestmentIdeaDiscardCategoryEnum.MACRO_TIMING,
];

@Component({
  selector: 'au-triage-discard-dialog',
  imports: [
    TranslocoDirective,
    HlmButtonImports,
    HlmDialogImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmTextareaImports,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <hlm-dialog
        [state]="open() ? 'open' : 'closed'"
        (closed)="onCancel()"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="sm:max-w-md"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('gap-finder.triage.DialogTitle') }} · {{ ticker() }}</h3>
            <p hlmDialogDescription>{{ t('gap-finder.triage.DialogDescription') }}</p>
          </hlm-dialog-header>

          <div class="grid gap-4 py-2">
            <div class="grid gap-2">
              <label
                hlmLabel
                for="discard-category"
              >
                {{ t('gap-finder.triage.DialogCategoryLabel') }}
                <span
                  aria-hidden="true"
                  class="text-muted-foreground/70 align-top text-xs"
                >
                  *
                </span>
              </label>
              <hlm-select
                [value]="category()"
                (valueChange)="onCategoryChange($event)"
              >
                <hlm-select-trigger
                  aria-required="true"
                  class="w-full"
                  buttonId="discard-category"
                >
                  <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
                  <ng-template
                    hlmSelectValueTemplate
                    let-value
                  >
                    {{ t('gap-finder.triage.DiscardCategoryOptions.' + value) }}
                  </ng-template>
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  @for (option of categoryOptions; track option) {
                    <hlm-select-item [value]="option">
                      {{ t('gap-finder.triage.DiscardCategoryOptions.' + option) }}
                    </hlm-select-item>
                  }
                </hlm-select-content>
              </hlm-select>
            </div>

            <div class="grid gap-2">
              <label
                hlmLabel
                for="discard-comment"
              >
                {{ t('gap-finder.triage.DialogCommentLabel') }}
                <span
                  aria-hidden="true"
                  class="text-muted-foreground/70 align-top text-xs"
                >
                  *
                </span>
              </label>
              <textarea
                id="discard-comment"
                aria-required="true"
                [value]="comment()"
                (input)="onCommentChange(commentValueOf($event))"
                hlmTextarea
              ></textarea>
            </div>
          </div>

          <hlm-dialog-footer>
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="onCancel()"
            >
              {{ t('gap-finder.triage.DialogCancel') }}
            </button>
            <button
              type="button"
              [disabled]="!canConfirm()"
              hlmBtn
              (click)="onConfirm()"
            >
              {{ t('gap-finder.triage.DialogConfirm') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class TriageDiscardDialog {
  // inputs
  readonly open = input(false);
  /** Ticker of the idea being discarded — shown in the dialog title for context. */
  readonly ticker = input('');

  // outputs
  readonly confirm = output<TriageDiscardPayload>();
  readonly cancel = output<void>();

  // state
  protected readonly categoryOptions = DISCARD_CATEGORY_OPTIONS;
  protected readonly category = signal<GapFinderInvestmentIdeaDiscardCategoryEnum | null>(null);
  protected readonly comment = signal('');

  /** The Confirmar gate (spec `triage-view`): BOTH a category AND a non-blank comment. */
  protected readonly canConfirm = computed(
    () => this.category() !== null && this.comment().trim().length > 0,
  );

  /** `hlm-select` emits `T | null | undefined` — normalize the empty cases to `null`. */
  onCategoryChange(value: GapFinderInvestmentIdeaDiscardCategoryEnum | null | undefined): void {
    this.category.set(value ?? null);
  }

  onCommentChange(value: string): void {
    this.comment.set(value);
  }

  /** Guarded emit — a programmatic call (or stale click) while the gate is unmet is a no-op. */
  onConfirm(): void {
    const category = this.category();
    if (!this.canConfirm() || category === null) return;
    this.confirm.emit({ category, comment: this.comment().trim() });
    this.reset();
  }

  onCancel(): void {
    this.reset();
    this.cancel.emit();
  }

  protected commentValueOf(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }

  private reset(): void {
    this.category.set(null);
    this.comment.set('');
  }
}
