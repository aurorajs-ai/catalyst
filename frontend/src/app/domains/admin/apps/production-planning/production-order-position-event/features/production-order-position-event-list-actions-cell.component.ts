/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
// #region AI customizations — finish action (T-244)
import {
  lucideCircleCheck,
  lucideMoreHorizontal,
  lucidePencil,
  lucideTrash2,
} from '@ng-icons/lucide';
// #endregion
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import {
  ProductionPlanningProductionOrderPositionEventStatusEnum,
  type ProductionPlanningProductionOrderPositionEvent,
} from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-production-order-position-event-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({ lucideCircleCheck, lucideMoreHorizontal, lucidePencil, lucideTrash2 }),
  ],
  template: `
    <ng-container *transloco="let t">
      <div class="flex">
        <!-- #region AI customizations — an empty menu is not offered (T-244) -->
        @if (hasActions) {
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
        }
        <!-- #endregion AI customizations -->
        <ng-template #menu>
          <hlm-dropdown-menu class="w-40">
            <!-- #region AI customizations — finish action (T-244), IN_PROGRESS only; edit and
            delete render only when their handlers are wired (the embedded dialog wires none) -->
            @if (canFinish) {
              <button
                data-testid="finish-menu-item"
                hlmDropdownMenuItem
                (click)="onFinish()"
              >
                <ng-icon
                  name="lucideCircleCheck"
                  class="mr-2"
                />
                {{ t('production-planning.production-order-position-event.Finish') }}
              </button>
            }
            @if (onRequestEdit()) {
              <button
                data-testid="edit-menu-item"
                hlmDropdownMenuItem
                (click)="onEdit()"
              >
                <ng-icon
                  name="lucidePencil"
                  class="mr-2"
                />
                {{ t('Edit') }}
              </button>
            }
            @if (onRequestDelete()) {
              <button
                data-testid="delete-menu-item"
                class="text-destructive"
                hlmDropdownMenuItem
                (click)="onDelete()"
              >
                <ng-icon
                  name="lucideTrash2"
                  class="mr-2"
                />
                {{ t('Delete') }}
              </button>
            }
            <!-- #endregion AI customizations -->
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class ProductionOrderPositionEventListActionsCell {
  // injections
  private readonly context =
    injectFlexRenderContext<CellContext<ProductionPlanningProductionOrderPositionEvent, unknown>>();

  // inputs
  // #region AI customizations — optional handlers (T-244): standalone wires all three, the
  // embedded dialog wires only `onRequestFinish`
  readonly onRequestEdit =
    input<(productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent) => void>();
  readonly onRequestDelete =
    input<(productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent) => void>();
  readonly onRequestFinish =
    input<(productionOrderPositionEvent: ProductionPlanningProductionOrderPositionEvent) => void>();
  // #endregion

  // #region AI customizations — finish action (T-244)
  // A getter, NOT `computed()`: `injectFlexRenderContext()` returns a Proxy whose `row.original`
  // is a plain property read, so a `computed` would cache the first row's status forever (cells
  // are reused per row index) — see `production-order-position-list-actions-cell.component.ts`.
  protected get canFinish(): boolean {
    return (
      this.onRequestFinish() != null &&
      this.context.row.original.status ===
        ProductionPlanningProductionOrderPositionEventStatusEnum.IN_PROGRESS
    );
  }

  // Same getter-not-`computed` reason as `canFinish`; `canFinish` itself already needs the row.
  protected get hasActions(): boolean {
    return this.canFinish || !!this.onRequestEdit() || !!this.onRequestDelete();
  }
  // #endregion

  onEdit() {
    this.onRequestEdit()?.(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()?.(this.context.row.original);
  }

  // #region AI customizations — finish action (T-244)
  onFinish() {
    this.onRequestFinish()?.(this.context.row.original);
  }
  // #endregion
}
