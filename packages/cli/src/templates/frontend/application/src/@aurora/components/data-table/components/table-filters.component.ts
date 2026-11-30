import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFilter, lucideListFilter, lucideX } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmButtonGroupImports } from '@spartan-ng/helm/button-group';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { describeFilterNode } from '../lib/describe-filter-node';
import { groupChildrenOf, groupOperatorOf, makeFilterGroup } from '../lib/filter-draft';
import type { FilterableColumn, FilterNode, FilterTree, RelationFilterSource } from '../types';
import { FilterBuilder } from './filter-builder.component';

/**
 * Toolbar host of the table filter: a split button whose first part opens the side panel
 * (`hlm-sheet`) that holds the builder, and whose second part, shown only while a filter is
 * applied, carries the node count and opens a popover with one chip per root node and a button
 * that clears the whole filter. Chips stay out of the toolbar so the table does not shift. The
 * filter changes only on the builder's `apply` or Clear (which removes it at once and keeps the
 * panel open); closing the panel any other way leaves the list and chips as they were.
 */
@Component({
  selector: 'au-table-filters',
  imports: [
    NgIcon,
    TranslocoDirective,
    HlmBadgeImports,
    HlmButtonImports,
    HlmButtonGroupImports,
    HlmPopoverImports,
    HlmSheetImports,
    FilterBuilder,
  ],
  providers: [provideIcons({ lucideFilter, lucideListFilter, lucideX })],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t"
      class="flex items-center"
    >
      <hlm-popover
        [state]="activeOpen() ? 'open' : 'closed'"
        align="end"
        sideOffset="6"
        (stateChanged)="activeOpen.set($event === 'open')"
      >
        <div hlmButtonGroup>
          <button
            data-filter-trigger
            hlmBtn
            variant="outline"
            size="sm"
            (click)="sheetOpen.set(true)"
          >
            <ng-icon
              name="lucideFilter"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('Filters') }}</span>
          </button>
          @if (nodes().length) {
            <button
              [attr.aria-label]="t('ActiveFiltersCount', { count: nodes().length })"
              data-active-filters-trigger
              hlmBtn
              hlmPopoverTrigger
              variant="outline"
              size="sm"
            >
              <ng-icon name="lucideListFilter" />
              <span
                class="bg-primary text-primary-foreground ml-1 inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold"
              >
                {{ nodes().length }}
              </span>
            </button>
          }
        </div>
        <hlm-popover-content
          *hlmPopoverPortal
          class="w-80"
        >
          <hlm-popover-header>
            <h3 hlmPopoverTitle>{{ t('ActiveFilters') }}</h3>
          </hlm-popover-header>
          <div class="flex flex-wrap gap-2">
            @for (node of nodes(); track $index) {
              <span
                class="max-w-full gap-1 pr-1"
                data-filter-chip
                hlmBadge
                variant="secondary"
              >
                <span class="truncate">{{ chipText(node) }}</span>
                <button
                  type="button"
                  [attr.aria-label]="t('Delete')"
                  hlmBtn
                  variant="ghost"
                  size="icon-xs"
                  (click)="removeNode($index)"
                >
                  <ng-icon name="lucideX" />
                </button>
              </span>
            }
          </div>
          <button
            type="button"
            class="self-end"
            hlmBtn
            variant="outline"
            size="sm"
            (click)="clearAll()"
          >
            {{ t('Clear') }}
          </button>
        </hlm-popover-content>
      </hlm-popover>

      <hlm-sheet
        [state]="sheetOpen() ? 'open' : 'closed'"
        side="right"
        (closed)="sheetOpen.set(false)"
      >
        <hlm-sheet-content
          *hlmSheetPortal
          class="data-[side=right]:sm:max-w-2xl"
          [closeLabel]="t('Close')"
        >
          <hlm-sheet-header>
            <h2
              class="flex items-center gap-2 text-lg"
              hlmSheetTitle
            >
              <ng-icon name="lucideFilter" />
              {{ t('Filters') }}
            </h2>
            <p hlmSheetDescription>{{ t('FiltersDescription') }}</p>
          </hlm-sheet-header>
          <!-- Deferred: the builder and its controls (pickers, selects) load when the panel
               first opens instead of in the initial bundle of every list. -->
          @defer (on immediate) {
            <au-filter-builder
              [columns]="columns()"
              [relationSources]="relationSources()"
              [value]="draft()"
              (apply)="onApply($event)"
              (cancel)="onCancel()"
              (cleared)="onCleared()"
              (draftChange)="draft.set($event)"
            />
          }
        </hlm-sheet-content>
      </hlm-sheet>
    </div>
  `,
})
export class TableFilters {
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly columns = input.required<FilterableColumn[]>();
  /** Data sources of the relation filter columns, keyed by column id. */
  readonly relationSources = input<Readonly<Record<string, RelationFilterSource>>>({});
  /**
   * Controlled value, mirrored into the chips without emitting `filtersChange` (same contract as
   * `au-table-search`'s `value`). Lets the host hydrate or clear the filter.
   */
  readonly value = input<FilterTree | null>(null);

  // outputs
  readonly filtersChange = output<FilterTree | null>();

  protected readonly sheetOpen = signal(false);
  protected readonly activeOpen = signal(false);

  /** The filter shown in the chips; follows `value` and also what the user applies here. */
  protected readonly tree = linkedSignal(() => this.value());

  /**
   * What the builder shows. It outlives the panel (the builder is destroyed on close), so edits
   * survive closing with X/Esc/backdrop until Cancel or a new applied filter resets it.
   */
  protected readonly draft = linkedSignal<FilterTree | null>(() => this.tree());

  protected readonly nodes = computed<readonly FilterNode[]>(() => {
    const tree = this.tree();
    return tree === null ? [] : groupChildrenOf(tree);
  });

  /**
   * Called from the template inside `*transloco`, so it re-runs on a language change; the column
   * labels come from `columns` at render time because a restored filter is built before the
   * translations load.
   */
  protected chipText(node: FilterNode): string {
    return describeFilterNode(node, {
      columns: this.columns(),
      relationSources: this.relationSources(),
      translator: this.transloco,
    });
  }

  /** A chip is a whole root node, so the operator that joins the others never changes. */
  protected removeNode(index: number): void {
    const tree = this.tree();
    if (tree === null) return;
    const rest = groupChildrenOf(tree).filter((_, position) => position !== index);
    if (rest.length === 0) {
      this.clearAll();
      return;
    }
    this.set(makeFilterGroup(groupOperatorOf(tree), rest));
  }

  /** The popover closes with the filter: its trigger disappears once nothing is applied. */
  protected clearAll(): void {
    this.activeOpen.set(false);
    this.set(null);
  }

  protected onApply(tree: FilterTree | null): void {
    this.set(tree);
    this.sheetOpen.set(false);
  }

  /**
   * Clear in the panel removes the filter at once; the panel stays open on the emptied draft. That
   * draft keeps the root operator, so it is restored after `set` resets `draft` to the null tree.
   */
  protected onCleared(): void {
    if (this.tree() === null) return;
    const emptied = this.draft();
    this.set(null);
    this.draft.set(emptied);
  }

  protected onCancel(): void {
    this.draft.set(this.tree());
    this.sheetOpen.set(false);
  }

  private set(tree: FilterTree | null): void {
    this.tree.set(tree);
    this.filtersChange.emit(tree);
  }
}
