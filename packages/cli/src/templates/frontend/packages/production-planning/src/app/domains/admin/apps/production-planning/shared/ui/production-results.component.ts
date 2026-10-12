import { Component, computed, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInfo } from '@ng-icons/lucide';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { kilogramsLabel } from '../pipes/grams-to-kg.pipe';
import { formatSecondsAsHms } from '../pipes/seconds-to-hms.pipe';

/** Shown when the backend has not written the value yet; a zero would read as a real measurement. */
const EMPTY_RESULT = '—';

/**
 * Read-only production-results block, shared by every module that displays the same three
 * `readonly: true` schema fields — `totalWeight`, `totalProcessedWeight`, `totalDuration` — the
 * backend writes them and the caller only displays them. Originally lived under
 * `production-order-position/features/`; moved to bounded-context `shared/ui/` once
 * `production-order-header-form.component.ts` started consuming it too (a module's `features/`
 * directory is not the place for a component another module imports —
 * `catalyst-project-structure`).
 *
 * `translationKeyPrefix` decouples the block from any one aggregate's i18n namespace (e.g.
 * `'production-planning.production-order-position'` or
 * `'production-planning.production-order-header'`) — both carry the exact same key suffixes
 * (`ProductionResults`, `TotalWeight`, `TotalWeightHint`, `TotalProcessedWeight`,
 * `TotalProcessedWeightHint`, `TotalDuration`).
 *
 * `host: contents` so the `col-span-*` children participate in the parent form's grid as if they
 * were direct children.
 */
@Component({
  selector: 'production-planning-production-results',
  imports: [TranslocoDirective, NgIcon, HlmTooltipImports],
  providers: [provideTranslocoScope('production-planning'), provideIcons({ lucideInfo })],
  host: { class: 'contents' },
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      @if (mode() === 'edit') {
        <div class="col-span-12 mt-1 flex items-center gap-3">
          <span class="text-muted-foreground shrink-0 text-xs font-medium">
            {{ t(translationKeyPrefix() + '.ProductionResults') }}
          </span>
          <span class="bg-border h-px flex-1"></span>
        </div>

        <div class="col-span-12 flex flex-col gap-1 md:col-span-4">
          <span class="text-muted-foreground flex items-center gap-1 text-xs">
            {{ t(translationKeyPrefix() + '.TotalWeight') }}
            <!-- tabindex + aria-label: the explanation must reach the keyboard and the screen
                 reader, not the mouse pointer alone. -->
            <span
              tabindex="0"
              class="inline-flex cursor-help"
              [attr.aria-label]="t(translationKeyPrefix() + '.TotalWeightHint')"
              [hlmTooltip]="t(translationKeyPrefix() + '.TotalWeightHint')"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </span>
          <span
            data-testid="total-weight"
            class="text-sm font-medium"
          >
            {{ totalWeightLabel() }}
          </span>
        </div>

        <div class="col-span-12 flex flex-col gap-1 md:col-span-4">
          <span class="text-muted-foreground flex items-center gap-1 text-xs">
            {{ t(translationKeyPrefix() + '.TotalProcessedWeight') }}
            <!-- tabindex + aria-label: the explanation must reach the keyboard and the screen
                 reader, not the mouse pointer alone. -->
            <span
              tabindex="0"
              class="inline-flex cursor-help"
              [attr.aria-label]="t(translationKeyPrefix() + '.TotalProcessedWeightHint')"
              [hlmTooltip]="t(translationKeyPrefix() + '.TotalProcessedWeightHint')"
            >
              <ng-icon
                name="lucideInfo"
                class="text-[length:--spacing(3.5)]"
              />
            </span>
          </span>
          <span
            data-testid="total-processed-weight"
            class="text-sm font-medium"
          >
            {{ totalProcessedWeightLabel() }}
          </span>
        </div>

        <div class="col-span-12 flex flex-col gap-1 md:col-span-4">
          <span class="text-muted-foreground text-xs">
            {{ t(translationKeyPrefix() + '.TotalDuration') }}
          </span>
          <span
            data-testid="total-duration"
            class="text-sm font-medium"
          >
            {{ totalDurationLabel() }}
          </span>
        </div>
      }
    </ng-container>
  `,
})
export class ProductionResultsComponent {
  readonly mode = input.required<'new' | 'edit'>();
  /** i18n namespace prefix for this block's keys, e.g. `'production-planning.production-order-position'`. */
  readonly translationKeyPrefix = input.required<string>();
  readonly totalWeight = input<number | null>(null);
  readonly totalProcessedWeight = input<number | null>(null);
  readonly totalDuration = input<number | null>(null);

  protected readonly totalWeightLabel = computed(() =>
    kilogramsLabel(this.totalWeight(), { empty: EMPTY_RESULT }),
  );
  protected readonly totalProcessedWeightLabel = computed(() =>
    kilogramsLabel(this.totalProcessedWeight(), { empty: EMPTY_RESULT }),
  );
  protected readonly totalDurationLabel = computed(() => {
    const seconds = this.totalDuration();
    return seconds == null ? EMPTY_RESULT : formatSecondsAsHms(seconds);
  });
}
