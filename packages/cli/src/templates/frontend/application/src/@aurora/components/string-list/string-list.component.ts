import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  CdkDrag,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
  type CdkDragDrop,
  type CdkDragSortEvent,
} from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChevronDown,
  lucideChevronRight,
  lucideGripVertical,
  lucideList,
  lucidePlus,
  lucideSearch,
  lucideTrash2,
  lucideX,
} from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmKbdImports } from '@spartan-ng/helm/kbd';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { hlm } from '@spartan-ng/helm/utils';

import {
  DEFAULT_SEPARATORS,
  addEntries,
  bulkStats,
  canAdd,
  commitDraft,
  displayRows,
  filterRows,
  hasChanges,
  parseEntries,
  removeItem,
  restoreAllRemoved,
  restoreItem,
  sortAlphabetical,
  summarize,
  toDraft,
  type AddOutcome,
  type DraftItem,
  type InsertPosition,
} from './string-list.logic';
import {
  STRING_LIST_DEFAULT_TEXTS,
  type StringListMode,
  type StringListTexts,
} from './string-list.texts';

/** Entry removed from an inline list; remembers where it was so Undo can put it back. */
interface RemovedEntry {
  value: string;
  index: number;
  addedAt?: number;
}

/**
 * Editor for a `string[]` with tens or hundreds of entries: search, add one or many, remove and
 * (optionally) reorder.
 *
 * - **dialog** (default): a one-line trigger with the item count; the list opens in a dialog that
 *   edits a draft and commits on Apply.
 * - **inline**: a collapsible panel inside the form; every change is written at once, with a
 *   single-level undo for the last removal.
 *
 * It is a Signal Forms value control (`value` model plus `disabled`, `readonly`, `invalid` and a
 * `touch` output), so it binds with `[formField]`; `[value]` + `(valueChange)` works too. It never
 * imports a translation library: every text comes from `translations` merged over English
 * defaults. Stacked over another dialog, an outside click closes only the list dialog: that relies
 * on the @spartan-ng/brain patch in `patches/` (see `patches/README.md`).
 *
 * @example Signal Forms
 * ```html
 * <au-string-list inputId="redirectUris" label="Redirect URIs" [formField]="form.redirectUris" />
 * ```
 */
@Component({
  selector: 'au-string-list',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    NgIcon,
    NgTemplateOutlet,
    HlmBadgeImports,
    HlmButtonImports,
    HlmDialogImports,
    HlmInputGroupImports,
    HlmKbdImports,
    HlmTextareaImports,
  ],
  providers: [
    provideIcons({
      lucideChevronDown,
      lucideChevronRight,
      lucideGripVertical,
      lucideList,
      lucidePlus,
      lucideSearch,
      lucideTrash2,
      lucideX,
    }),
  ],
  host: { class: 'block' },
  styles: [
    `
      /* The CDK placeholder is a clone of the row: hide its content and draw the 2px target line. */
      .cdk-drag-placeholder {
        background: transparent;
        box-shadow: inset 0 2px 0 var(--primary);
      }
      .cdk-drag-placeholder > * {
        visibility: hidden;
      }
      .drop-below .cdk-drag-placeholder {
        box-shadow: inset 0 -2px 0 var(--primary);
      }
      .cdk-drag-preview {
        background: var(--popover);
        border-radius: var(--radius-lg);
        box-shadow: 0 4px 12px rgb(0 0 0 / 0.15);
      }
      .cdk-drag-animating {
        transition: transform 150ms ease;
      }
    `,
  ],
  template: `
    @if (mode() === 'dialog') {
      <div
        data-testid="string-list-trigger-wrapper"
        [class]="triggerClass()"
      >
        <ng-icon
          name="lucideList"
          aria-hidden="true"
          class="text-muted-foreground shrink-0 text-base"
        />
        <button
          #trigger
          data-testid="string-list-trigger"
          aria-haspopup="dialog"
          type="button"
          class="flex min-w-0 flex-1 items-center gap-2 text-left text-sm whitespace-nowrap outline-none"
          [attr.aria-label]="triggerLabel()"
          [id]="triggerId()"
          (click)="openDialog()"
        >
          @if (value().length === 0) {
            <span class="text-muted-foreground">{{ texts().emptyList }}</span>
          } @else {
            <span>{{ texts().itemsInList(value().length) }}</span>
            <span class="text-muted-foreground min-w-0 truncate font-mono text-xs">
              {{ preview() }}
            </span>
          }
        </button>
        <button
          data-testid="string-list-trigger-action"
          tabindex="-1"
          type="button"
          class="shrink-0"
          variant="ghost"
          size="xs"
          hlmBtn
          (click)="openDialog()"
        >
          @if (viewOnly()) {
            {{ texts().view }}
          } @else {
            <ng-icon name="lucidePlus" />
            {{ texts().add }}
          }
        </button>
      </div>

      <hlm-dialog
        [state]="open() ? 'open' : 'closed'"
        (closed)="onDialogClosed()"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          data-testid="string-list-dialog"
          class="flex max-h-[90vh] flex-col sm:max-w-lg"
          [closeLabel]="texts().cancel"
        >
          <hlm-dialog-header class="shrink-0">
            <h2 hlmDialogTitle>{{ label() }}</h2>
            <p hlmDialogDescription>
              {{ bulkEnabled() ? texts().descriptionBulk : texts().description }}
            </p>
          </hlm-dialog-header>

          <!-- min-h-0 lets the textarea (field-sizing-content) and the list shrink and scroll inside the 90vh cap -->
          <div class="flex min-h-0 flex-1 flex-col gap-3">
            @if (bulkMode() && bulkEnabled()) {
              <ng-container *ngTemplateOutlet="bulkTpl" />
            } @else {
              <ng-container *ngTemplateOutlet="toolbarTpl" />
              <ng-container *ngTemplateOutlet="listTpl" />
            }
          </div>

          @if (!viewOnly()) {
            <hlm-dialog-footer
              data-testid="string-list-footer"
              class="shrink-0 items-center sm:justify-between"
            >
              <span
                data-testid="string-list-footer-summary"
                class="text-muted-foreground text-xs"
              >
                {{ footerSummary() }}
              </span>
              <div class="flex justify-end gap-2">
                <button
                  data-testid="string-list-cancel"
                  type="button"
                  variant="outline"
                  size="sm"
                  hlmBtn
                  (click)="cancel()"
                >
                  {{ texts().cancel }}
                </button>
                <button
                  data-testid="string-list-apply"
                  type="button"
                  [disabled]="!dirty()"
                  size="sm"
                  hlmBtn
                  (click)="apply()"
                >
                  {{ texts().apply }}
                </button>
              </div>
            </hlm-dialog-footer>
          }
        </hlm-dialog-content>
      </hlm-dialog>
    } @else {
      <div
        class="border-input dark:bg-input/30 overflow-hidden rounded-lg border shadow-xs"
        [class.bg-muted]="viewOnly()"
        [class.border-destructive]="invalid()"
        (focusout)="onInlineFocusOut($event)"
      >
        <button
          #trigger
          data-testid="string-list-header"
          type="button"
          class="hover:bg-muted flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm outline-none"
          [attr.aria-label]="triggerLabel()"
          [attr.aria-expanded]="expanded()"
          [attr.aria-controls]="panelId"
          [id]="triggerId()"
          (click)="expanded.set(!expanded())"
        >
          <ng-icon
            aria-hidden="true"
            [name]="expanded() ? 'lucideChevronDown' : 'lucideChevronRight'"
          />
          <span class="font-medium">
            {{ value().length === 0 ? texts().emptyList : texts().itemsInList(value().length) }}
          </span>
          @if (!expanded()) {
            <span class="text-muted-foreground ms-auto text-xs">
              {{ viewOnly() ? texts().view : texts().show }}
            </span>
          }
        </button>

        @if (expanded()) {
          <div
            class="border-border flex flex-col gap-2 border-t p-3"
            [id]="panelId"
          >
            @if (bulkMode() && bulkEnabled()) {
              <ng-container *ngTemplateOutlet="bulkTpl" />
            } @else {
              <ng-container *ngTemplateOutlet="toolbarTpl" />
            }
          </div>

          @if (!(bulkMode() && bulkEnabled())) {
            <ng-container *ngTemplateOutlet="listTpl" />
          }

          @if (lastRemoved(); as removed) {
            <div
              data-testid="string-list-undo-bar"
              role="status"
              class="bg-muted border-border flex items-center justify-between border-t py-1 ps-3 pe-1"
            >
              <span class="text-muted-foreground text-xs">
                {{ texts().removedValue(removed.value) }}
              </span>
              <button
                data-testid="string-list-undo-bar-action"
                type="button"
                variant="ghost"
                size="sm"
                hlmBtn
                (click)="undoRemove()"
              >
                {{ texts().undo }}
              </button>
            </div>
          }
        }
      </div>
    }

    <!-- Search / add input, messages and the meta line -->
    <ng-template #toolbarTpl>
      <div class="flex items-center gap-2">
        <hlm-input-group class="flex-1">
          <hlm-input-group-addon>
            <ng-icon
              name="lucideSearch"
              aria-hidden="true"
            />
          </hlm-input-group-addon>
          <input
            #searchInput
            data-testid="string-list-search"
            type="text"
            [attr.aria-label]="texts().searchPlaceholder"
            [placeholder]="texts().searchPlaceholder"
            [value]="query()"
            autocomplete="off"
            hlmInputGroupInput
            (input)="onQuery($event)"
            (keydown.enter)="onEnter($event)"
            (paste)="onPaste($event)"
          />
          @if (query() !== '') {
            <hlm-input-group-addon align="inline-end">
              <button
                data-testid="string-list-search-clear"
                type="button"
                class="bg-muted-foreground/30 text-foreground hover:bg-muted-foreground/50 flex size-5 items-center justify-center rounded-full text-xs transition-colors"
                [attr.aria-label]="texts().clearSearch"
                (click)="clearSearch()"
              >
                <ng-icon
                  name="lucideX"
                  aria-hidden="true"
                />
              </button>
            </hlm-input-group-addon>
          }
        </hlm-input-group>
        @if (bulkEnabled()) {
          <button
            data-testid="string-list-bulk-toggle"
            type="button"
            variant="outline"
            size="sm"
            hlmBtn
            (click)="enterBulk()"
          >
            {{ texts().bulkAdd }}
          </button>
        }
      </div>
      @if (error(); as message) {
        <p
          data-testid="string-list-error"
          role="alert"
          class="text-destructive -mt-1 text-xs"
        >
          {{ message }}
        </p>
      }
      @if (info(); as message) {
        <p
          data-testid="string-list-info"
          role="status"
          class="text-foreground -mt-1 text-xs"
        >
          {{ message }}
        </p>
      }
      <div
        data-testid="string-list-meta"
        class="text-muted-foreground flex items-center justify-between gap-2 text-xs"
      >
        <span>{{ metaText() }}</span>
        @if (mode() === 'dialog' && !viewOnly() && summary().removed > 0) {
          <button
            data-testid="string-list-restore-all"
            type="button"
            class="text-foreground hover:underline"
            (click)="restoreAll()"
          >
            {{ texts().restoreRemoved }}
          </button>
        }
      </div>
    </ng-template>

    <!-- The scrollable list of rows -->
    <ng-template #listTpl>
      <div
        data-testid="string-list-list"
        [class]="listClass()"
        [class.drop-below]="dropBelow()"
        [cdkDropListDisabled]="reorderLocked()"
        cdkDropList
        (cdkDropListDropped)="onDrop($event)"
        (cdkDropListSorted)="onSorted($event)"
      >
        @if (canAddNow()) {
          <button
            data-testid="string-list-add-row"
            type="button"
            class="hover:bg-muted border-border flex w-full items-center gap-2 border-b px-3 py-2 text-left text-sm"
            (click)="submitQuery()"
          >
            <ng-icon
              name="lucidePlus"
              aria-hidden="true"
            />
            <span class="min-w-0 flex-1 truncate">{{ addLabel() }}</span>
            <kbd hlmKbd>Enter</kbd>
          </button>
        }
        @for (row of visibleRows(); track row.value) {
          <div
            data-testid="string-list-row"
            class="hover:bg-muted border-border flex min-h-9 items-center gap-2 border-b py-1 ps-3 pe-1 last:border-b-0"
            [attr.data-value]="row.value"
            [cdkDragDisabled]="reorderLocked()"
            cdkDrag
          >
            @if (reorderable()) {
              <button
                data-testid="string-list-handle"
                type="button"
                class="text-muted-foreground -ms-1 flex shrink-0 cursor-grab items-center outline-none"
                [attr.aria-label]="texts().reorder(row.value)"
                cdkDragHandle
                (keydown.alt.arrowup)="onHandleKey($event, row.value, -1)"
                (keydown.alt.arrowdown)="onHandleKey($event, row.value, 1)"
              >
                <ng-icon
                  name="lucideGripVertical"
                  aria-hidden="true"
                />
              </button>
            }
            <span
              class="min-w-0 flex-1 truncate font-mono text-[13px]"
              [class.line-through]="row.status === 'removed'"
              [class.text-muted-foreground]="row.status === 'removed'"
              [title]="row.value"
            >
              {{ row.value }}
            </span>
            @if (row.status === 'removed') {
              <button
                data-testid="string-list-undo"
                type="button"
                variant="ghost"
                size="sm"
                hlmBtn
                (click)="restore(row.value)"
              >
                {{ texts().undo }}
              </button>
            } @else {
              @if (row.status === 'added') {
                <span
                  data-testid="string-list-new"
                  variant="secondary"
                  hlmBadge
                >
                  {{ texts().newBadge }}
                </span>
              }
              @if (!viewOnly()) {
                <button
                  data-testid="string-list-remove"
                  type="button"
                  class="text-muted-foreground size-7"
                  [attr.aria-label]="texts().remove + ' ' + row.value"
                  variant="ghost"
                  size="icon-sm"
                  hlmBtn
                  (click)="remove(row.value)"
                >
                  <ng-icon [name]="mode() === 'dialog' ? 'lucideTrash2' : 'lucideX'" />
                </button>
              }
            }
          </div>
        } @empty {
          <p class="text-muted-foreground p-6 text-center text-sm">
            {{ items().length === 0 ? texts().emptyList : texts().noMatches }}
          </p>
        }
      </div>
    </ng-template>

    <!-- Bulk add: a textarea that replaces the search box and the list -->
    <ng-template #bulkTpl>
      <textarea
        data-testid="string-list-bulk-text"
        class="font-mono text-[13px]"
        [placeholder]="texts().bulkPlaceholder"
        [value]="bulkText()"
        rows="10"
        hlmTextarea
        (input)="onBulkText($event)"
      ></textarea>
      @if (error(); as message) {
        <p
          data-testid="string-list-error"
          role="alert"
          class="text-destructive text-xs"
        >
          {{ message }}
        </p>
      }
      <div class="flex items-center justify-between gap-2">
        <span
          data-testid="string-list-bulk-stats"
          class="text-muted-foreground text-xs"
        >
          @if (bulkEntries().length === 0) {
            {{ texts().bulkHint }}
          } @else {
            {{ texts().bulkDetected(bulkSummary().total) }} ·
            {{ texts().bulkExisting(bulkSummary().existing) }}
          }
        </span>
        <div class="flex gap-1">
          <button
            data-testid="string-list-bulk-back"
            type="button"
            variant="ghost"
            size="sm"
            hlmBtn
            (click)="exitBulk()"
          >
            {{ texts().back }}
          </button>
          <button
            data-testid="string-list-bulk-submit"
            type="button"
            [disabled]="bulkSummary().fresh === 0"
            variant="secondary"
            size="sm"
            hlmBtn
            (click)="submitBulk()"
          >
            {{ texts().addCount(bulkSummary().fresh) }}
          </button>
        </div>
      </div>
    </ng-template>
  `,
})
export class StringList {
  private static _nextId = 0;

  // ─── Value control contract (Signal Forms) ────────────────────────────────

  readonly value = model<string[]>([]);
  readonly disabled = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly invalid = input<boolean>(false);
  /** Emitted after Apply/close (dialog) and when focus leaves the panel (inline). */
  readonly touch = output<void>();

  // ─── Options ──────────────────────────────────────────────────────────────

  readonly mode = input<StringListMode>('dialog');
  /** Dialog title; also part of the trigger's accessible name. */
  readonly label = input<string>();
  /** Forwarded to the trigger (dialog) or the panel header (inline) so `<label for>` works. */
  readonly inputId = input<string | null>(null);
  readonly insertPosition = input<InsertPosition>('end');
  readonly sortable = input(false, { transform: booleanAttribute });
  /** Keeps the stored array sorted; overrides `sortable` and `insertPosition`. */
  readonly alphabetical = input(false, { transform: booleanAttribute });
  readonly bulkAdd = input(true, { transform: booleanAttribute });
  readonly separators = input<RegExp>(DEFAULT_SEPARATORS);
  /** Returns the already translated rejection message for a value, or null when it is valid. */
  readonly validator = input<((value: string) => string | null) | undefined>(undefined);
  readonly translations = input<Partial<StringListTexts>>({});

  // ─── State ────────────────────────────────────────────────────────────────

  protected readonly open = signal(false);
  protected readonly draft = signal<DraftItem[]>([]);
  protected readonly expanded = signal(false);
  protected readonly lastRemoved = signal<RemovedEntry | null>(null);
  protected readonly query = signal('');
  protected readonly error = signal<string | null>(null);
  protected readonly info = signal<string | null>(null);
  protected readonly bulkMode = signal(false);
  protected readonly bulkText = signal('');
  /** Direction of the drag in progress: the target line goes under the row when moving down. */
  protected readonly dropBelow = signal(false);
  /** Values added in this inline session, mapped to their sequence (drives the New badge). */
  private readonly _sessionAdded = signal<ReadonlyMap<string, number>>(new Map());

  protected readonly autoId = `au-string-list-${++StringList._nextId}`;
  protected readonly panelId = `${this.autoId}-panel`;
  protected readonly triggerId = computed(() => this.inputId() ?? this.autoId);

  private readonly _injector = inject(Injector);
  private readonly _liveAnnouncer = inject(LiveAnnouncer);
  private readonly _trigger = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly _searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private _warned = false;

  // ─── Derived ──────────────────────────────────────────────────────────────

  protected readonly texts = computed<StringListTexts>(() => ({
    ...STRING_LIST_DEFAULT_TEXTS,
    ...this.translations(),
  }));

  protected readonly viewOnly = computed(() => this.disabled() || this.readonly());
  protected readonly bulkEnabled = computed(() => this.bulkAdd() && !this.viewOnly());
  /** `alphabetical` wins over `sortable`. */
  protected readonly effectiveSortable = computed(() => this.sortable() && !this.alphabetical());
  protected readonly reorderable = computed(() => this.effectiveSortable() && !this.viewOnly());
  /** Visible indexes stop matching stored indexes while a search filters the rows. */
  protected readonly reorderLocked = computed(
    () => !this.reorderable() || this.effectiveQuery().trim() !== '',
  );

  /** The working list: the draft in dialog mode, the live value in inline mode. */
  protected readonly items = computed<DraftItem[]>(() =>
    this.mode() === 'dialog' ? this.draft() : toDraft(this.value(), this._sessionAdded()),
  );
  protected readonly entries = computed(() =>
    parseEntries(this.query(), this.separators(), this.bulkAdd()),
  );
  /** A multi-value text is an entry to add, not a filter. */
  protected readonly effectiveQuery = computed(() =>
    this.bulkAdd() && this.entries().length > 1 ? '' : this.query(),
  );
  protected readonly rows = computed(() =>
    displayRows(this.items(), {
      sortable: this.effectiveSortable(),
      alphabetical: this.alphabetical(),
    }),
  );
  protected readonly visibleRows = computed(() => filterRows(this.rows(), this.effectiveQuery()));
  protected readonly canAddNow = computed(
    () => !this.viewOnly() && canAdd(this.items(), this.entries()),
  );
  protected readonly addLabel = computed(() => {
    const entries = this.entries();

    return entries.length > 1
      ? this.texts().addMany(entries.length)
      : this.texts().addValue(entries[0] ?? '');
  });
  protected readonly summary = computed(() => summarize(this.items()));
  protected readonly dirty = computed(() =>
    hasChanges(this.draft(), this.value(), this.alphabetical()),
  );
  protected readonly bulkEntries = computed(() =>
    parseEntries(this.bulkText(), this.separators(), true),
  );
  protected readonly bulkSummary = computed(() => bulkStats(this.items(), this.bulkEntries()));

  /** Name of the trigger: the field label followed by the item count, e.g. "Tags: 2 items in the list". */
  protected readonly triggerLabel = computed(() => {
    const label = this.label();
    const count = this.value().length;
    const summary = count === 0 ? this.texts().emptyList : this.texts().itemsInList(count);

    return label ? `${label}: ${summary}` : null;
  });

  protected readonly preview = computed(() => {
    const [first, second, ...rest] = this.value();

    if (first === undefined) {
      return '';
    }

    const head = second === undefined ? first : `${first}, ${second}`;

    return rest.length > 0 ? `${head} ${this.texts().previewMore(rest.length)}` : head;
  });

  protected readonly metaText = computed(() => {
    const total = this.items().length;
    const texts = this.texts();

    if (this.effectiveQuery().trim() !== '') {
      return texts.matchCount(this.visibleRows().length, total);
    }

    return this.mode() === 'inline' && !this.viewOnly() ? texts.inlineHint : texts.itemCount(total);
  });

  protected readonly footerSummary = computed(() => {
    if (!this.dirty()) {
      return this.texts().noChanges;
    }

    const { added, removed } = this.summary();
    const parts: string[] = [];

    if (added > 0) {
      parts.push(this.texts().addedCount(added));
    }

    if (removed > 0) {
      parts.push(this.texts().removedCount(removed));
    }

    // A reorder is the only change that has no count of its own.
    return parts.length > 0 ? parts.join(' · ') : this.texts().reordered;
  });

  protected readonly triggerClass = computed(() =>
    hlm(
      'border-input dark:bg-input/30 focus-within:border-ring focus-within:ring-ring/50 flex h-8 items-center gap-2 rounded-lg border ps-2.5 pe-[3px] shadow-xs transition-[color,box-shadow] focus-within:ring-[3px]',
      this.value().length === 0 && 'border-dashed',
      this.viewOnly() && 'bg-muted dark:bg-muted',
      this.invalid() &&
        'border-destructive ring-destructive/20 dark:ring-destructive/40 focus-within:border-destructive focus-within:ring-destructive/20 ring-[3px]',
    ),
  );

  protected readonly listClass = computed(() =>
    this.mode() === 'dialog'
      ? 'border-border max-h-[300px] overflow-auto rounded-lg border'
      : 'border-border max-h-[320px] overflow-auto border-t',
  );

  constructor() {
    effect(() => {
      if (this.sortable() && this.alphabetical() && !this._warned && isDevMode()) {
        this._warned = true;
        console.warn(
          'au-string-list: `alphabetical` overrides `sortable`; the list is kept sorted and has no drag handles.',
        );
      }
    });
  }

  /** Focuses the trigger (dialog) or the panel header (inline). */
  focus(): void {
    this._trigger()?.nativeElement.focus();
  }

  // ─── Dialog lifecycle ─────────────────────────────────────────────────────

  protected openDialog(): void {
    if (this.open()) {
      return;
    }

    this.resetTransient();
    this.draft.set(toDraft(this.alphabetical() ? sortAlphabetical(this.value()) : this.value()));
    this.open.set(true);
  }

  protected onDialogClosed(): void {
    this.open.set(false);
    this.resetTransient();
    this.touch.emit();
  }

  protected cancel(): void {
    this.open.set(false);
  }

  protected apply(): void {
    if (!this.dirty()) {
      return;
    }

    this.value.set(commitDraft(this.draft(), this.alphabetical()));
    this.open.set(false);
  }

  protected onInlineFocusOut(event: FocusEvent): void {
    const panel = event.currentTarget as HTMLElement;

    if (!panel.contains(event.relatedTarget as Node | null)) {
      this.touch.emit();
    }
  }

  // ─── Search and add ───────────────────────────────────────────────────────

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.error.set(null);
    this.info.set(null);
  }

  protected onEnter(event: Event): void {
    // Enter inside a form must add the entry, not submit the form.
    event.preventDefault();
    this.submitQuery();
  }

  protected onPaste(event: ClipboardEvent): void {
    if (!this.bulkEnabled()) {
      return;
    }

    // An <input> strips line breaks on paste, so a multi-line clipboard is added directly.
    const pasted = parseEntries(
      event.clipboardData?.getData('text') ?? '',
      this.separators(),
      true,
    );

    if (pasted.length < 2) {
      return;
    }

    event.preventDefault();
    this.addAll(pasted, false);
  }

  protected submitQuery(): void {
    const entries = this.entries();

    if (this.viewOnly() || entries.length === 0) {
      return;
    }

    this.addAll(entries, false);
  }

  protected clearSearch(): void {
    this.clearQuery();
    this.error.set(null);
    this.info.set(null);
    this._searchInput()?.nativeElement.focus();
  }

  protected enterBulk(): void {
    this.error.set(null);
    this.info.set(null);
    this.bulkText.set('');
    this.bulkMode.set(true);
  }

  protected exitBulk(): void {
    this.error.set(null);
    this.bulkMode.set(false);
  }

  protected onBulkText(event: Event): void {
    this.bulkText.set((event.target as HTMLTextAreaElement).value);
    this.error.set(null);
  }

  protected submitBulk(): void {
    if (this.addAll(this.bulkEntries(), true)) {
      this.bulkText.set('');
      this.bulkMode.set(false);
    }
  }

  // ─── Remove and restore ───────────────────────────────────────────────────

  protected remove(value: string): void {
    if (this.viewOnly()) {
      return;
    }

    if (this.mode() === 'dialog') {
      this.draft.update((items) => removeItem(items, value));

      return;
    }

    const index = this.value().indexOf(value);

    if (index < 0) {
      return;
    }

    this.lastRemoved.set({ value, index, addedAt: this._sessionAdded().get(value) });
    this._sessionAdded.update((added) => {
      const next = new Map(added);

      next.delete(value);

      return next;
    });
    this.value.set(this.value().filter((candidate) => candidate !== value));
  }

  protected restore(value: string): void {
    this.draft.update((items) => restoreItem(items, value));
  }

  protected restoreAll(): void {
    this.draft.update((items) => restoreAllRemoved(items));
  }

  protected undoRemove(): void {
    const removed = this.lastRemoved();

    if (!removed) {
      return;
    }

    const next = [...this.value()];

    next.splice(Math.min(removed.index, next.length), 0, removed.value);

    if (removed.addedAt !== undefined) {
      const addedAt = removed.addedAt;

      this._sessionAdded.update((added) => new Map(added).set(removed.value, addedAt));
    }

    this.value.set(this.alphabetical() ? sortAlphabetical(next) : next);
    this.lastRemoved.set(null);
  }

  // ─── Reorder ──────────────────────────────────────────────────────────────

  protected onSorted(event: CdkDragSortEvent): void {
    this.dropBelow.set(event.currentIndex > event.previousIndex);
  }

  protected onDrop(event: Pick<CdkDragDrop<unknown>, 'previousIndex' | 'currentIndex'>): void {
    this.dropBelow.set(false);
    this.moveItem(event.previousIndex, event.currentIndex);
  }

  /** Alt+ArrowUp / Alt+ArrowDown on a handle: moves one position and announces it. */
  protected onHandleKey(event: Event, value: string, delta: -1 | 1): void {
    event.preventDefault();

    if (this.reorderLocked()) {
      return;
    }

    const from = this.items().findIndex((item) => item.value === value);
    const to = from + delta;

    if (!this.moveItem(from, to)) {
      return;
    }

    // Angular moves the row node, which makes the browser drop its focus.
    const handle = event.currentTarget as HTMLElement;

    afterNextRender(() => handle.focus(), { injector: this._injector });
    this._liveAnnouncer.announce(this.texts().moved(to + 1, this.items().length));
  }

  private moveItem(from: number, to: number): boolean {
    const items = [...this.items()];

    if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
      return false;
    }

    moveItemInArray(items, from, to);

    if (this.mode() === 'dialog') {
      this.draft.set(items);
    } else {
      this.value.set(commitDraft(items, false));
    }

    return true;
  }

  // ─── Internals ────────────────────────────────────────────────────────────

  /**
   * Adds entries to the working list and reports the outcome. Returns whether anything changed.
   * An entry that changes nothing keeps the input text so the user can fix it.
   */
  private addAll(entries: string[], alwaysReport: boolean): boolean {
    const texts = this.texts();
    const outcome = addEntries(this.items(), entries, {
      insertPosition: this.insertPosition(),
      alphabetical: this.alphabetical(),
      validator: this.validator(),
    });
    const changed = outcome.added.length + outcome.restored.length;

    this.info.set(null);

    if (changed === 0) {
      this.error.set(this.rejection(entries, outcome));

      return false;
    }

    this.error.set(null);
    this.clearQuery();
    this.setItems(outcome.items);

    if (entries.length > 1 || alwaysReport) {
      const parts = [texts.added(changed)];

      if (outcome.duplicates.length > 0) {
        parts.push(texts.duplicatesIgnored(outcome.duplicates.length));
      }

      if (outcome.invalid.length > 0) {
        parts.push(texts.invalidIgnored(outcome.invalid.length));
      }

      this.info.set(`${parts.join(' · ')}.`);
    }

    return true;
  }

  private rejection(entries: string[], outcome: AddOutcome): string | null {
    if (outcome.invalid.length > 0) {
      return outcome.invalid[0].message;
    }

    if (outcome.duplicates.length > 0) {
      return entries.length === 1 ? this.texts().duplicate(entries[0]) : this.texts().allDuplicates;
    }

    return null;
  }

  /** Dialog: updates the draft. Inline: writes the value at once and drops the undo bar. */
  private setItems(items: DraftItem[]): void {
    if (this.mode() === 'dialog') {
      this.draft.set(items);

      return;
    }

    this._sessionAdded.set(
      new Map(
        items
          .filter((item) => item.status === 'added')
          .map((item): [string, number] => [item.value, item.addedAt ?? 0]),
      ),
    );
    this.lastRemoved.set(null);
    this.value.set(commitDraft(items, this.alphabetical()));
  }

  /**
   * Empties the search box. The native input is cleared directly: `[value]` only writes when the
   * bound signal changes, so text and Enter arriving in one browser task would leave the old text.
   */
  private clearQuery(): void {
    this.query.set('');

    const input = this._searchInput()?.nativeElement;

    if (input) {
      input.value = '';
    }
  }

  private resetTransient(): void {
    this.clearQuery();
    this.error.set(null);
    this.info.set(null);
    this.bulkMode.set(false);
    this.bulkText.set('');
  }
}

export const StringListImports = [StringList] as const;
