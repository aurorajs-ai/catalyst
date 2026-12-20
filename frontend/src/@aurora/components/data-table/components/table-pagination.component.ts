import { Component, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChevronLeft,
  lucideChevronRight,
  lucideChevronsLeft,
  lucideChevronsRight,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { hlmMuted } from '@spartan-ng/helm/typography';
import type { RowData } from '@tanstack/angular-table';
import type { AuroraTable } from '../lib/table-engine';
import { DEFAULT_PAGE_SIZE_OPTIONS } from '../types';

@Component({
  selector: 'au-table-pagination',
  imports: [
    FormsModule,
    NgIcon,
    TranslocoDirective,
    HlmButtonImports,
    HlmLabelImports,
    HlmSelectImports,
  ],
  providers: [
    provideIcons({
      lucideChevronLeft,
      lucideChevronRight,
      lucideChevronsLeft,
      lucideChevronsRight,
    }),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t"
      class="mt-1 flex items-center justify-between"
    >
      <span class="${hlmMuted} hidden sm:inline">
        @if (readOnly()) {
          {{ table().getRowCount() }} {{ t('Rows') }}
        } @else {
          {{ selectedCount() ?? table().getSelectedRowModel().rows.length }} {{ t('Of') }}
          {{ table().getRowCount() }}
          {{ t('RowsSelected') }}
        }
      </span>
      <div class="flex w-full items-center gap-2 sm:w-auto sm:gap-8">
        <div class="flex items-center gap-2">
          <span
            class="hidden sm:inline"
            hlmLabel
          >
            {{ t('RowsPerPage') }}
          </span>
          <hlm-select
            class="inline-block"
            [ngModel]="table().atoms.pagination.get().pageSize"
            (ngModelChange)="table().setPageSize($event); table().resetPageIndex()"
          >
            <hlm-select-trigger
              class="mr-1 inline-flex h-8 w-fit"
              size="sm"
            >
              <hlm-select-value placeholder="{{ pageSizes()[0] }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-group>
                @for (size of pageSizes(); track size) {
                  <hlm-select-item [value]="size">
                    {{ size === 10000 ? 'All' : size }}
                  </hlm-select-item>
                }
              </hlm-select-group>
            </hlm-select-content>
          </hlm-select>
        </div>

        <span hlmLabel>
          {{ t('Page') }} {{ table().atoms.pagination.get().pageIndex + 1 }} {{ t('Of') }}
          {{ table().getPageCount() }}
        </span>

        <div class="ml-auto flex space-x-1 sm:ml-0">
          <button
            class="hidden sm:inline-flex"
            [disabled]="!table().getCanPreviousPage()"
            hlmBtn
            variant="outline"
            size="icon-sm"
            (click)="table().firstPage()"
          >
            <ng-icon name="lucideChevronsLeft" />
          </button>
          <button
            [disabled]="!table().getCanPreviousPage()"
            hlmBtn
            variant="outline"
            size="icon-sm"
            (click)="table().previousPage()"
          >
            <ng-icon name="lucideChevronLeft" />
          </button>
          <button
            [disabled]="!table().getCanNextPage()"
            hlmBtn
            variant="outline"
            size="icon-sm"
            (click)="table().nextPage()"
          >
            <ng-icon name="lucideChevronRight" />
          </button>
          <button
            class="hidden sm:inline-flex"
            [disabled]="!table().getCanNextPage()"
            hlmBtn
            variant="outline"
            size="icon-sm"
            (click)="table().lastPage()"
          >
            <ng-icon name="lucideChevronsRight" />
          </button>
        </div>
      </div>
    </div>
  `,
})
export class TablePagination<T extends RowData> {
  readonly table = input.required<AuroraTable<T>>();
  readonly pageSizes = input<readonly number[]>(DEFAULT_PAGE_SIZE_OPTIONS);
  /**
   * When true, hides the row-selection count and shows only the total row count.
   * Use for read-only tables (e.g. report viewer) that have no row selection.
   */
  readonly readOnly = input<boolean>(false);
  /**
   * Overrides the selected-row count. A table that keeps its selection across pages (server
   * pagination) passes it, because `getSelectedRowModel()` only sees the rows of the current page.
   */
  readonly selectedCount = input<number | undefined>(undefined);
}
