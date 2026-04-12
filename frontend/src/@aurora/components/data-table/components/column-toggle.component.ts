import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  signal,
  untracked,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideColumns3, lucideGripVertical, lucideLock, lucideLockOpen } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import type { Table, VisibilityState } from '@tanstack/angular-table';
import type { LabeledColumn } from '../types';

interface ColumnToggleItem extends LabeledColumn {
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
            @for (item of toggleItems(); track item.key) {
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
                  [checked]="item.visible"
                  [disabled]="!item.canHide"
                  (checkedChange)="toggleVisibility(item.key)"
                />
                <span class="flex-1 truncate text-sm">{{ item.label }}</span>
                <button
                  class="inline-flex size-6 items-center justify-center rounded-full transition-colors"
                  [class]="
                    item.sticky
                      ? 'bg-foreground/8 text-foreground hover:bg-foreground/15'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  "
                  (click)="toggleSticky(item.key)"
                >
                  <ng-icon
                    [name]="item.sticky ? 'lucideLock' : 'lucideLockOpen'"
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
            (click)="reset()"
          >
            {{ t('ResetToDefault') }}
          </button>
        </div>
      </hlm-popover-content>
    </hlm-popover>
  `,
})
export class ColumnToggleComponent<T> {
  // inputs
  readonly table = input.required<Table<T>>();
  readonly columns = input.required<LabeledColumn[]>();

  // signals
  readonly toggleItems = signal<ColumnToggleItem[]>([]);

  // variables
  private defaultItems: ColumnToggleItem[] = [];

  constructor() {
    effect(() => {
      const table = this.table();
      const labelMap = new Map(this.columns().map((c) => [c.key, c.label]));

      untracked(() => {
        const current = this.toggleItems();

        // initialize toggle items if empty or if column labels have changed
        if (current.length === 0) {
          const items = table.getAllColumns().map((col) => ({
            key: col.id,
            label: labelMap.get(col.id) ?? col.id,
            visible: col.getIsVisible(),
            canHide: col.getCanHide(),
            sticky: false,
          }));
          this.defaultItems = items.map((item) => ({ ...item }));
          this.toggleItems.set(items);
        } else {
          const needsUpdate = current.some((item) => {
            const newLabel = labelMap.get(item.key);
            return newLabel && newLabel !== item.label;
          });
          if (needsUpdate) {
            this.toggleItems.set(
              current.map((item) => ({ ...item, label: labelMap.get(item.key) ?? item.label })),
            );
          }
        }
      });
    });
  }

  onDrop(event: CdkDragDrop<ColumnToggleItem[]>) {
    const items = [...this.toggleItems()];
    moveItemInArray(items, event.previousIndex, event.currentIndex);
    this.toggleItems.set(items);
    this.applyToTable();
  }

  toggleVisibility(key: string) {
    this.toggleItems.update((items) =>
      items.map((item) => (item.key === key ? { ...item, visible: !item.visible } : item)),
    );
    this.applyToTable();
  }

  toggleSticky(key: string) {
    this.toggleItems.update((items) =>
      items.map((item) => (item.key === key ? { ...item, sticky: !item.sticky } : item)),
    );
  }

  reset() {
    this.toggleItems.set(this.defaultItems.map((item) => ({ ...item })));
    this.applyToTable();
  }

  private applyToTable() {
    const items = this.toggleItems();

    const visibility: VisibilityState = {};
    for (const item of items) {
      if (item.canHide) {
        visibility[item.key] = item.visible;
      }
    }
    this.table().setColumnVisibility(visibility);

    this.table().setColumnOrder(items.map((item) => item.key));
  }
}
