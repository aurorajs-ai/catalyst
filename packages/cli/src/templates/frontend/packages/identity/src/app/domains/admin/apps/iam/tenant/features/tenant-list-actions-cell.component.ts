/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideMoreHorizontal, lucidePencil, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type IamTenant } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-tenant-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideEye, lucideMoreHorizontal, lucidePencil, lucideTrash2 })],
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
            <!-- #region AI customizations — managed row opens read-only View instead of
            Edit/Delete (T-201): View reuses the SAME onRequestEdit callback that opens the
            dialog, since the read-only lock is derived from the loaded record's managedBy,
            not from which action opened it. -->
            @if (isManaged()) {
              <button
                data-testid="view-menu-item"
                hlmDropdownMenuItem
                (click)="onView()"
              >
                <ng-icon
                  name="lucideEye"
                  class="mr-2"
                />
                {{ t('View') }}
              </button>
            } @else {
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
            <!-- #endregion -->
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class TenantListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<IamTenant, unknown>>();

  // inputs
  readonly onRequestEdit = input.required<(tenant: IamTenant) => void>();
  readonly onRequestDelete = input.required<(tenant: IamTenant) => void>();

  // A non-null managedBy means another module owns this row (design D7): the menu offers
  // View instead of Edit/Delete — the dialog is otherwise unreachable for a managed record.
  protected readonly isManaged = computed(() => this.context.row.original.managedBy != null);

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  // View opens the SAME tenant dialog Edit would; the dialog derives its own read-only
  // lock from the loaded record's managedBy (T-201).
  onView() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }
}
