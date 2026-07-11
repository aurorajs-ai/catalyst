/**
 * Row actions for the triage inbox (design.md D7) — calqued structurally from
 * `ReportSelectorActionsCell` / `InvestmentIdeaListActionsCell` (same trigger button +
 * `hlm-dropdown-menu` shape). Content per design: «Estudiar» (lupa) · separator · «Descartar…»
 * (destructive) on active rows; a single «Restaurar» on already-discarded rows (a discarded idea
 * is not re-discarded, and "Estudiar" on a consciously-discarded idea would contradict the
 * discard — restore it first).
 *
 * Dumb: `injectFlexRenderContext` for the row, callback inputs to the page (the flexRender
 * `inputs` mechanism — same as every list actions-cell in the app).
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMoreHorizontal, lucideRotateCcw, lucideSearch, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
import type { TriageRow } from './triage.derive';

@Component({
  selector: 'au-triage-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucideRotateCcw, lucideSearch, lucideTrash2 })],
  template: `
    <ng-container *transloco="let t">
      <div class="flex">
        <button
          class="h-6 w-6 p-0.5"
          [hlmDropdownMenuTrigger]="menu"
          align="start"
          hlmBtn
          variant="ghost"
        >
          <ng-icon name="lucideMoreHorizontal" />
          <span class="sr-only">{{ t('OpenMenu') }}</span>
        </button>
        <ng-template #menu>
          <hlm-dropdown-menu class="w-44">
            @if (isDiscarded) {
              <button
                hlmDropdownMenuItem
                (click)="onRestore()"
              >
                <ng-icon
                  name="lucideRotateCcw"
                  class="mr-2"
                />
                {{ t('gap-finder.triage.Restore') }}
              </button>
            } @else {
              <button
                hlmDropdownMenuItem
                (click)="onStudy()"
              >
                <ng-icon
                  name="lucideSearch"
                  class="mr-2"
                />
                {{ t('gap-finder.triage.Study') }}
              </button>
              <hlm-dropdown-menu-separator />
              <button
                class="text-destructive"
                hlmDropdownMenuItem
                (click)="onDiscard()"
              >
                <ng-icon
                  name="lucideTrash2"
                  class="mr-2"
                />
                {{ t('gap-finder.triage.DiscardAction') }}
              </button>
            }
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class TriageActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<TriageRow, unknown>>();

  // inputs
  readonly onRequestStudy = input.required<(row: TriageRow) => void>();
  readonly onRequestDiscard = input.required<(row: TriageRow) => void>();
  readonly onRequestRestore = input.required<(row: TriageRow) => void>();

  /** `discardedAt IS NOT NULL` = discarded (the state discriminator — design.md D1). */
  protected get isDiscarded(): boolean {
    return this.context.row.original.idea.discardedAt != null;
  }

  onStudy(): void {
    this.onRequestStudy()(this.context.row.original);
  }

  onDiscard(): void {
    this.onRequestDiscard()(this.context.row.original);
  }

  onRestore(): void {
    this.onRequestRestore()(this.context.row.original);
  }
}
