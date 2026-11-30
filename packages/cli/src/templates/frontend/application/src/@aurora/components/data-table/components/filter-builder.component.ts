import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import {
  emptyFilterLeaf,
  groupChildrenOf,
  groupOperatorOf,
  isFilterLeaf,
  makeFilterGroup,
} from '../lib/filter-draft';
import { encodeFilterTree } from '../lib/filter-tree-codec';
import {
  buildWorkingStateMetadata,
  parseWorkingState,
  type GroupOperator,
} from '../lib/parse-working-state';
import type {
  FilterableColumn,
  FilterGroup,
  FilterLeaf,
  FilterNode,
  FilterTree,
  RelationFilterSource,
} from '../types';
import { FilterCondition } from './filter-condition.component';

/**
 * Side-panel body of the table filter: edits a DRAFT copy of `value` (a root group plus at most one
 * level of subgroups), reports each edit on `draftChange` and hands it to the host as the filter only
 * on `apply`, except Clear, which the host applies at once through `cleared`. Presentational: it never touches the list, so closing the panel without applying leaves
 * the list as it was.
 *
 * A group is addressed by `groupIndex`: `null` is the root, a number is the index of a subgroup among
 * the root's children (the format allows one level only, so that is enough to reach any group).
 */
@Component({
  selector: 'au-filter-builder',
  imports: [
    NgTemplateOutlet,
    NgIcon,
    TranslocoDirective,
    HlmButtonImports,
    HlmToggleGroupImports,
    FilterCondition,
  ],
  providers: [provideIcons({ lucideX })],
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <div
      *transloco="let t"
      class="flex min-h-0 flex-1 flex-col"
    >
      <div class="flex-1 overflow-y-auto px-4 pb-4">
        <ng-container
          *ngTemplateOutlet="groupTemplate; context: { group: draft(), groupIndex: null }"
        />
      </div>
      <div class="flex items-center justify-between gap-2 border-t p-4">
        <button
          type="button"
          hlmBtn
          variant="ghost"
          size="sm"
          (click)="clear()"
        >
          {{ t('Clear') }}
        </button>
        <div class="flex items-center gap-2">
          <button
            type="button"
            hlmBtn
            variant="outline"
            size="sm"
            (click)="cancel.emit()"
          >
            {{ t('Cancel') }}
          </button>
          <button
            type="button"
            [disabled]="!canApply()"
            hlmBtn
            size="sm"
            (click)="applyDraft()"
          >
            {{ t('Apply') }}
          </button>
        </div>
      </div>

      <ng-template
        #groupTemplate
        let-group="group"
        let-groupIndex="groupIndex"
      >
        <div
          class="flex flex-col gap-2"
          [attr.data-subgroup]="groupIndex === null ? null : ''"
          [class]="groupIndex === null ? '' : 'rounded-md border border-dashed p-2'"
        >
          <div class="flex items-center justify-between gap-2">
            <hlm-toggle-group
              type="single"
              [nullable]="false"
              [value]="operatorOf(group)"
              variant="outline"
              size="sm"
              (valueChange)="onGroupOperator(groupIndex, $event)"
            >
              <button
                hlmToggleGroupItem
                value="and"
              >
                {{ t('And') }}
              </button>
              <button
                hlmToggleGroupItem
                value="or"
              >
                {{ t('Or') }}
              </button>
            </hlm-toggle-group>
            @if (groupIndex !== null) {
              <button
                type="button"
                [attr.aria-label]="t('Delete')"
                hlmBtn
                variant="ghost"
                size="icon-sm"
                (click)="remove(null, groupIndex)"
              >
                <ng-icon name="lucideX" />
              </button>
            }
          </div>

          @for (child of childrenOf(group); track $index) {
            @if (asLeaf(child); as leaf) {
              <au-filter-condition
                [columns]="columns()"
                [leaf]="leaf"
                [relationSources]="relationSources()"
                (change)="onLeafChange(groupIndex, $index, $event)"
                (remove)="remove(groupIndex, $index)"
              />
            } @else {
              <ng-container
                *ngTemplateOutlet="groupTemplate; context: { group: child, groupIndex: $index }"
              />
            }
          }

          <div class="flex items-center gap-2">
            <button
              type="button"
              hlmBtn
              variant="outline"
              size="sm"
              (click)="addCondition(groupIndex)"
            >
              {{ t('AddCondition') }}
            </button>
            @if (groupIndex === null) {
              <button
                type="button"
                hlmBtn
                variant="outline"
                size="sm"
                (click)="addGroup()"
              >
                {{ t('AddGroup') }}
              </button>
            }
          </div>
        </div>
      </ng-template>
    </div>
  `,
})
export class FilterBuilder {
  // inputs
  readonly columns = input.required<FilterableColumn[]>();
  readonly relationSources = input<Readonly<Record<string, RelationFilterSource>>>({});
  readonly value = input<FilterTree | null>(null);

  // outputs
  readonly apply = output<FilterTree | null>();
  readonly cancel = output<void>();
  /** Clear removes the applied filter at once, so the host acts on it without waiting for apply. */
  readonly cleared = output<void>();
  /** Every edit, so the host can keep the draft while the panel is closed. */
  readonly draftChange = output<FilterGroup>();

  /** Copied from `value` (and again whenever it changes); edits replace nodes, never mutate them. */
  protected readonly draft = linkedSignal<FilterTree | null, FilterGroup>({
    source: this.value,
    computation: (value) => value ?? makeFilterGroup('and', []),
  });

  private readonly metadata = computed(() =>
    buildWorkingStateMetadata(
      this.columns().map((column) => ({
        id: column.key,
        filterable: true as const,
        filter: column.filter,
      })),
      {
        operators: Object.fromEntries(
          this.columns().map((column) => [column.key, column.operators]),
        ),
      },
    ),
  );

  /**
   * The parser is the judge: a draft is appliable exactly when the parser would accept it for the
   * same columns (values present and well-formed, no empty subgroup, size caps). A relation id is
   * reported `deferred` because no lookup runs here, which still means the shape is valid.
   */
  protected readonly canApply = computed(() => {
    const draft = this.draft();
    if (groupChildrenOf(draft).length === 0) return true;
    const result = parseWorkingState({ filter: encodeFilterTree(draft) }, this.metadata());
    return result.filter === 'valid' || result.filter === 'deferred';
  });

  protected operatorOf(group: FilterGroup): GroupOperator {
    return groupOperatorOf(group);
  }

  protected childrenOf(group: FilterGroup): readonly FilterNode[] {
    return groupChildrenOf(group);
  }

  protected asLeaf(node: FilterNode): FilterLeaf | null {
    return isFilterLeaf(node) ? node : null;
  }

  protected onGroupOperator(groupIndex: number | null, operator: unknown): void {
    if (operator !== 'and' && operator !== 'or') return;
    this.editGroup(groupIndex, (group) => makeFilterGroup(operator, groupChildrenOf(group)));
  }

  protected onLeafChange(groupIndex: number | null, index: number, leaf: FilterLeaf): void {
    this.editGroup(groupIndex, (group) =>
      makeFilterGroup(
        groupOperatorOf(group),
        groupChildrenOf(group).map((child, position) => (position === index ? leaf : child)),
      ),
    );
  }

  protected addCondition(groupIndex: number | null): void {
    const leaf = emptyFilterLeaf(this.columns()[0]);
    this.editGroup(groupIndex, (group) =>
      makeFilterGroup(groupOperatorOf(group), [...groupChildrenOf(group), leaf]),
    );
  }

  /** A new subgroup joins its conditions the other way round than the root: that is why it exists. */
  protected addGroup(): void {
    this.editGroup(null, (root) => {
      const inverse: GroupOperator = groupOperatorOf(root) === 'and' ? 'or' : 'and';
      return makeFilterGroup(groupOperatorOf(root), [
        ...groupChildrenOf(root),
        makeFilterGroup(inverse, []),
      ]);
    });
  }

  protected remove(groupIndex: number | null, index: number): void {
    this.editGroup(groupIndex, (group) =>
      makeFilterGroup(
        groupOperatorOf(group),
        groupChildrenOf(group).filter((_, position) => position !== index),
      ),
    );
  }

  protected clear(): void {
    this.setDraft(makeFilterGroup(groupOperatorOf(this.draft()), []));
    this.cleared.emit();
  }

  protected applyDraft(): void {
    const draft = this.draft();
    this.apply.emit(groupChildrenOf(draft).length === 0 ? null : draft);
  }

  private editGroup(groupIndex: number | null, edit: (group: FilterGroup) => FilterGroup): void {
    const root = this.draft();
    if (groupIndex === null) {
      this.setDraft(edit(root));
      return;
    }
    const children = groupChildrenOf(root).map((child, position) =>
      position === groupIndex && !isFilterLeaf(child) ? edit(child) : child,
    );
    this.setDraft(makeFilterGroup(groupOperatorOf(root), children));
  }

  private setDraft(draft: FilterGroup): void {
    this.draft.set(draft);
    this.draftChange.emit(draft);
  }
}
