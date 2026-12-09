/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideClipboardPaste,
  lucideCopy,
  lucideMoreHorizontal,
  lucidePencil,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type IamRole } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-role-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({
      lucideClipboardPaste,
      lucideCopy,
      lucideMoreHorizontal,
      lucidePencil,
      lucideTrash2,
    }),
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
          <hlm-dropdown-menu class="w-48">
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
              hlmDropdownMenuItem
              (click)="onCopyPermissions()"
            >
              <ng-icon
                name="lucideCopy"
                class="mr-2"
              />
              {{ t('iam.role.CopyPermissions') }}
            </button>
            <button
              hlmDropdownMenuItem
              (click)="onImportPermissions()"
            >
              <ng-icon
                name="lucideClipboardPaste"
                class="mr-2"
              />
              {{ t('iam.role.ImportPermissions') }}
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
export class RoleListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<IamRole, unknown>>();

  // inputs
  readonly onRequestEdit = input.required<(role: IamRole) => void>();
  readonly onRequestDelete = input.required<(role: IamRole) => void>();
  readonly onRequestCopyPermissions = input.required<(role: IamRole) => void>();
  readonly onRequestImportPermissions = input.required<(role: IamRole) => void>();

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }

  onCopyPermissions() {
    this.onRequestCopyPermissions()(this.context.row.original);
  }

  onImportPermissions() {
    this.onRequestImportPermissions()(this.context.row.original);
  }
}
