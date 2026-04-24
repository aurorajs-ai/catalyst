import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePencil, lucideTrash2 } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { type CellContext, injectFlexRenderContext } from '@tanstack/angular-table';

/**
 * Internal actions cell for `GridElementsManagerComponent`. Rendered per row
 * with two icon buttons — Edit and Delete — that invoke the callback inputs
 * provided by the parent manager. Not exported from the public barrel.
 */
@Component({
  selector: 'aurora-grid-elements-manager-actions-cell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, HlmButtonImports, HlmIconImports],
  providers: [provideIcons({ lucidePencil, lucideTrash2 })],
  template: `
    <div class="flex justify-end gap-1">
      <button
        class="h-7 w-7 p-0"
        [attr.aria-label]="editAriaLabel()"
        hlmBtn
        variant="ghost"
        size="sm"
        (click)="onEditClick()"
      >
        <ng-icon
          name="lucidePencil"
          hlm
          size="sm"
        />
      </button>
      <button
        class="text-destructive h-7 w-7 p-0"
        [attr.aria-label]="deleteAriaLabel()"
        hlmBtn
        variant="ghost"
        size="sm"
        (click)="onDeleteClick()"
      >
        <ng-icon
          name="lucideTrash2"
          hlm
          size="sm"
        />
      </button>
    </div>
  `,
})
export class GridElementsManagerActionsCell<T> {
  private readonly context = injectFlexRenderContext<CellContext<T, unknown>>();

  readonly onEdit = input.required<(row: T) => void>();
  readonly onDelete = input.required<(row: T) => void>();
  readonly editAriaLabel = input<string>('Edit');
  readonly deleteAriaLabel = input<string>('Delete');

  protected onEditClick(): void {
    this.onEdit()(this.context.row.original);
  }

  protected onDeleteClick(): void {
    this.onDelete()(this.context.row.original);
  }
}
