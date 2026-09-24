/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { Component, inject, input } from '@angular/core';
// #region AI customizations — close batch action (T-194)
import { CurrentAccountService } from '@aurora';
// #endregion
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
// #region AI customizations — close batch action (T-194)
import {
  lucideCircleCheck,
  lucideMoreHorizontal,
  lucidePencil,
  lucideTrash2,
} from '@ng-icons/lucide';
// #endregion
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
// #region AI customizations — close batch action (T-194)
import { isCloseableStatus } from '../data-access/production-order-position.derive';
// #endregion

@Component({
  selector: 'au-production-order-position-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({ lucideCircleCheck, lucideMoreHorizontal, lucidePencil, lucideTrash2 }),
  ],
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
          <hlm-dropdown-menu class="w-40">
            <!-- #region AI customizations — position actions disabled (T-194 close batch;
            generalized in T-197 to Edit and Delete), so this item stays visible (never hidden)
            but disabled while the embedding header form has unsaved edits, since any mutation
            triggers a header refetch that would discard them -->
            <button
              data-testid="edit-menu-item"
              [disabled]="isActionsDisabled()()"
              hlmDropdownMenuItem
              (click)="onEdit()"
            >
              <ng-icon
                name="lucidePencil"
                class="mr-2"
              />
              {{ t('Edit') }}
            </button>
            <!-- #endregion AI customizations -->
            <!-- #region AI customizations — close batch action (T-194), ON_HOLD only; disabled
            (not hidden) while the embedding header form has unsaved edits, since closing
            triggers a header refetch that would discard them -->
            @if (canClose) {
              <button
                data-testid="close-menu-item"
                [disabled]="isActionsDisabled()()"
                hlmDropdownMenuItem
                (click)="onClose()"
              >
                <ng-icon
                  name="lucideCircleCheck"
                  class="mr-2"
                />
                {{ t('production-planning.production-order-position.CloseBatch') }}
              </button>
            }
            <!-- #endregion AI customizations -->
            <!-- #region AI customizations — position actions disabled (T-194 close batch;
            generalized in T-197 to Edit and Delete) -->
            <button
              data-testid="delete-menu-item"
              class="text-destructive"
              [disabled]="isActionsDisabled()()"
              hlmDropdownMenuItem
              (click)="onDelete()"
            >
              <ng-icon
                name="lucideTrash2"
                class="mr-2"
              />
              {{ t('Delete') }}
            </button>
            <!-- #endregion AI customizations -->
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class ProductionOrderPositionListActionsCell {
  // injections
  private readonly context =
    injectFlexRenderContext<CellContext<ProductionPlanningProductionOrderPosition, unknown>>();
  // #region AI customizations — close batch action (T-194)
  private readonly currentAccount = inject(CurrentAccountService);
  // #endregion

  // #region AI customizations — close batch action (T-194): visible only while ON_HOLD AND with
  // the `productionPlanning.productionOrderPosition.update` permission — the same permission the
  // backend guards both the mutation resolver and the REST controller with
  // (`production-planning-close-production-order-position.resolver.ts:10`), mirrors
  // `canProvision` in `production-order-header-list-actions-cell.component.ts`.
  //
  // A getter, NOT `computed()`. `injectFlexRenderContext()` returns a Proxy whose
  // `row.original` read is a plain property access rather than a signal, so a `computed`
  // would track no dependency and cache the FIRST row's status forever. Cell instances are
  // reused per row INDEX (no `getRowId`), so a stale computed shows/hides this item for the
  // WRONG row after a close, refetch, page or sort. Same fix as `DateCell.display`
  // (`@aurora/components/data-table/cells/date-cell.component.ts`) applied to `getValue()`.
  protected get canClose(): boolean {
    return (
      isCloseableStatus(this.context.row.original.status) &&
      this.currentAccount.hasPermission('productionPlanning.productionOrderPosition.update')
    );
  }
  // #endregion

  // inputs
  readonly onRequestEdit =
    input.required<(productionOrderPosition: ProductionPlanningProductionOrderPosition) => void>();
  readonly onRequestDelete =
    input.required<(productionOrderPosition: ProductionPlanningProductionOrderPosition) => void>();
  // #region AI customizations — close batch action (T-194)
  readonly onRequestClose =
    input.required<(productionOrderPosition: ProductionPlanningProductionOrderPosition) => void>();
  // #endregion
  // #region AI customizations — position actions disabled (T-194 close batch; generalized in
  // T-197 to Edit and Delete): disables (never hides) the Edit, Delete and Close items while the
  // embedding header form has unsaved edits.
  //
  // A FUNCTION input, not a boolean. A boolean would only refresh when flexRender re-runs
  // `cell()`, which happens in the directive's `ngDoCheck` — i.e. only when the table's own
  // view is checked. Calling the function HERE, in this component's OWN template
  // (`isActionsDisabled()()`), makes the host's signal a dependency of THIS view, so Angular
  // marks it dirty when that signal changes, whether or not the table is checked. Default
  // permissive.
  readonly isActionsDisabled = input<() => boolean>(() => false);
  // #endregion

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }

  // #region AI customizations — close batch action (T-194)
  onClose() {
    this.onRequestClose()(this.context.row.original);
  }
  // #endregion
}
