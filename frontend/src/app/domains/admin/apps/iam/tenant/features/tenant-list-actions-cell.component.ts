/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMoreHorizontal, lucidePencil, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type IamTenant } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-tenant-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucidePencil, lucideTrash2 })],
  template: `
    <ng-container *transloco="let t">
      @if (!isManaged()) {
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
      }
    </ng-container>
  `,
})
export class TenantListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<IamTenant, unknown>>();

  // inputs
  readonly onRequestEdit = input.required<(tenant: IamTenant) => void>();
  readonly onRequestDelete = input.required<(tenant: IamTenant) => void>();

  // A non-null managedBy means another module owns this row (design D7): both actions hidden,
  // so no action remains and the menu trigger itself is hidden too.
  protected readonly isManaged = computed(() => this.context.row.original.managedBy != null);

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }
}
