/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMoreHorizontal, lucidePencil, lucidePlugZap, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type ToolsFileStorage } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';

@Component({
  selector: 'au-file-storage-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [provideIcons({ lucideMoreHorizontal, lucidePencil, lucidePlugZap, lucideTrash2 })],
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
          <hlm-dropdown-menu class="min-w-40">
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
            <!-- #region customizations -->
            <button
              data-action="test-connection"
              hlmDropdownMenuItem
              (click)="onTestConnection()"
            >
              <ng-icon
                name="lucidePlugZap"
                class="mr-2"
              />
              {{ t('tools.file-storage.TestConnection') }}
            </button>
            <!-- #endregion customizations -->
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
export class FileStorageListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<ToolsFileStorage, unknown>>();

  // inputs
  readonly onRequestEdit = input.required<(fileStorage: ToolsFileStorage) => void>();
  readonly onRequestDelete = input.required<(fileStorage: ToolsFileStorage) => void>();
  readonly onRequestTestConnection = input.required<(fileStorage: ToolsFileStorage) => void>();

  onTestConnection() {
    this.onRequestTestConnection()(this.context.row.original);
  }

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }
}
