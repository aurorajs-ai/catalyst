import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideZap } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
import {
  summarizePositionEvents,
  type PositionEventsSummary,
} from '../data-access/production-order-position.derive';

/**
 * Events column cell of the embedded lots list: a lightning button that opens the lot's events
 * dialog, with a badge counting them. The badge is accented while one event is still IN_PROGRESS.
 */
@Component({
  selector: 'au-production-order-position-events-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmBadgeImports],
  providers: [provideIcons({ lucideZap })],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <button
        class="relative"
        [attr.aria-label]="
          summary.hasRunning
            ? t('production-planning.production-order-position.EventsCountRunning', {
                count: summary.count,
              })
            : t('production-planning.production-order-position.EventsCount', {
                count: summary.count,
              })
        "
        hlmBtn
        variant="ghost"
        size="icon-xs"
        (click)="onOpen()"
      >
        <ng-icon name="lucideZap" />
        <span
          data-testid="events-badge"
          aria-hidden="true"
          class="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px] leading-none"
          [attr.data-running]="summary.hasRunning"
          [variant]="summary.hasRunning ? 'default' : 'secondary'"
          hlmBadge
        >
          {{ summary.count }}
        </span>
      </button>
    </ng-container>
  `,
})
export class ProductionOrderPositionEventsCell {
  private readonly context =
    injectFlexRenderContext<CellContext<ProductionPlanningProductionOrderPosition, unknown>>();

  readonly onRequestOpen =
    input.required<(productionOrderPosition: ProductionPlanningProductionOrderPosition) => void>();

  // A getter, NOT `computed()`: `row.original` of the flexRender context is a plain property read,
  // so a `computed` would cache the first row forever (cells are reused per row index) — same
  // reason as `canClose` in `production-order-position-list-actions-cell.component.ts`.
  protected get summary(): PositionEventsSummary {
    return summarizePositionEvents(this.context.row.original.events);
  }

  onOpen() {
    this.onRequestOpen()(this.context.row.original);
  }
}
