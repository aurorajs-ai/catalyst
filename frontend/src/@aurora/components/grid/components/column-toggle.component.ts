import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, effect, input, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideColumns3, lucideGripVertical, lucideLock, lucideLockOpen } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import type { Table, VisibilityState } from '@tanstack/angular-table';

interface ColumnOrderItem {
  key: string;
  label: string;
  visible: boolean;
  sticky: boolean;
  canHide: boolean;
}

@Component({
  selector: 'au-column-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DragDropModule,
    NgIcon,
    TranslocoDirective,
    HlmButtonImports,
    HlmCheckboxImports,
    HlmIconImports,
    HlmPopoverImports,
  ],
  providers: [provideIcons({ lucideColumns3, lucideGripVertical, lucideLock, lucideLockOpen })],
  host: { class: 'block' },
  template: `
    <hlm-popover
      *transloco="let t"
      align="end"
    >
      <button
        hlmPopoverTrigger
        hlmBtn
        variant="outline"
        size="sm"
      >
        <ng-icon
          name="lucideColumns3"
          class="sm:mr-1"
          hlm
          size="sm"
        />
        <span class="hidden sm:inline">{{ t('Columns') }}</span>
      </button>
      <hlm-popover-content
        *hlmPopoverPortal
        class="w-64 p-4"
      >
        <div class="space-y-3">
          <h4 class="text-sm font-medium">{{ t('ManageColumns') }}</h4>
          <div
            class="max-h-[300px] space-y-1 overflow-y-auto"
            cdkDropList
            (cdkDropListDropped)="onDrop($event)"
          >
            @for (col of columnOrder(); track col.key) {
              <div
                class="hover:bg-accent flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors"
                cdkDrag
              >
                <ng-icon
                  name="lucideGripVertical"
                  class="text-muted-foreground cursor-grab"
                  hlm
                  size="xs"
                />
                <hlm-checkbox
                  [checked]="col.visible"
                  [disabled]="!col.canHide"
                  (checkedChange)="toggleVisibility(col.key)"
                />
                <span class="flex-1 truncate text-sm">{{ col.label }}</span>
                <button
                  class="inline-flex size-6 items-center justify-center rounded-full transition-colors"
                  [class]="
                    col.sticky
                      ? 'bg-foreground/8 text-foreground hover:bg-foreground/15'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  "
                  (click)="toggleSticky(col.key)"
                >
                  <ng-icon
                    [name]="col.sticky ? 'lucideLock' : 'lucideLockOpen'"
                    hlm
                    size="xs"
                  />
                </button>
              </div>
            }
          </div>
          <button
            class="text-muted-foreground hover:text-foreground w-full text-xs"
            hlmBtn
            variant="ghost"
            size="sm"
            (click)="resetColumns()"
          >
            {{ t('ResetToDefault') }}
          </button>
        </div>
      </hlm-popover-content>
    </hlm-popover>
  `,
})
export class ColumnToggleComponent<T> {
  readonly table = input.required<Table<T>>();

  readonly columnOrder = signal<ColumnOrderItem[]>([]);
  private defaultColumnOrder: ColumnOrderItem[] = [];

  constructor() {
    effect(() => {
      const table = this.table();
      if (this.columnOrder().length === 0) {
        const columns = table.getAllColumns().map((col) => ({
          key: col.id,
          label: col.columnDef.id ?? col.id,
          visible: col.getIsVisible(),
          canHide: col.getCanHide(),
          sticky: false,
        }));
        this.defaultColumnOrder = columns.map((c) => ({ ...c }));
        this.columnOrder.set(columns);
      }
    });
  }

  onDrop(event: CdkDragDrop<ColumnOrderItem[]>) {
    const items = [...this.columnOrder()];
    moveItemInArray(items, event.previousIndex, event.currentIndex);
    this.columnOrder.set(items);
    this.applyToTable();
  }

  toggleVisibility(key: string) {
    this.columnOrder.update((cols) =>
      cols.map((c) => (c.key === key ? { ...c, visible: !c.visible } : c)),
    );
    this.applyToTable();
  }

  toggleSticky(key: string) {
    this.columnOrder.update((cols) =>
      cols.map((c) => (c.key === key ? { ...c, sticky: !c.sticky } : c)),
    );
  }

  resetColumns() {
    this.columnOrder.set(this.defaultColumnOrder.map((c) => ({ ...c })));
    this.applyToTable();
  }

  private applyToTable() {
    const cols = this.columnOrder();

    const visibility: VisibilityState = {};
    for (const col of cols) {
      if (col.canHide) {
        visibility[col.key] = col.visible;
      }
    }
    this.table().setColumnVisibility(visibility);

    this.table().setColumnOrder(cols.map((c) => c.key));
  }
}
