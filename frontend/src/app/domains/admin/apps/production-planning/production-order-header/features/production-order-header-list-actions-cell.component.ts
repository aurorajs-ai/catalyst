/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { Component, computed, inject, input } from '@angular/core';
import { CurrentAccountService } from '@aurora';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArchive, lucideMoreHorizontal, lucidePencil, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type ProductionPlanningProductionOrderHeader } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
import { isProvisionableStatus } from '../data-access/production-order-header.derive';

@Component({
  selector: 'au-production-order-header-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideArchive, lucideMoreHorizontal, lucidePencil, lucideTrash2 })],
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
            <!-- #region customizations — provision action, PENDING campaigns + update permission (BR-PROD-HEADER-008) -->
            @if (canProvision()) {
              <button
                data-testid="provision-menu-item"
                hlmDropdownMenuItem
                (click)="onProvision()"
              >
                <ng-icon
                  name="lucideArchive"
                  class="mr-2"
                />
                {{ t('production-planning.production-order-header.Provision') }}
              </button>
            }
            <!-- #endregion customizations -->
            <button
              hlmDropdownMenuItem
              (click)="onEdit()"
            >
              <ng-icon
                name="lucidePencil"
                class="mr-2"
              />
              {{ t('Edit') }}
            </button>
            <button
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
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class ProductionOrderHeaderListActionsCell {
  // injections
  private readonly context =
    injectFlexRenderContext<CellContext<ProductionPlanningProductionOrderHeader, unknown>>();
  private readonly currentAccount = inject(CurrentAccountService);

  // #region customizations — provision visibility: provisionable status + update permission
  protected readonly canProvision = computed(
    () =>
      isProvisionableStatus(this.context.row.original.status) &&
      this.currentAccount.hasPermission('productionPlanning.productionOrderHeader.update'),
  );
  // #endregion customizations

  // inputs
  readonly onRequestEdit =
    input.required<(productionOrderHeader: ProductionPlanningProductionOrderHeader) => void>();
  readonly onRequestDelete =
    input.required<(productionOrderHeader: ProductionPlanningProductionOrderHeader) => void>();
  readonly onRequestProvision =
    input.required<(productionOrderHeader: ProductionPlanningProductionOrderHeader) => void>();

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }

  onProvision() {
    this.onRequestProvision()(this.context.row.original);
  }
}
