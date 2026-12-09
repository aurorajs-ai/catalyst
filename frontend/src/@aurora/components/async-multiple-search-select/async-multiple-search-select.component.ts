import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideChevronsUpDown, lucideSearch, lucideX } from '@ng-icons/lucide';
import { BrnCommand, BrnCommandInput } from '@spartan-ng/brain/command';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCommandImports } from '@spartan-ng/helm/command';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { debounce, filter, map, of, Subject, timer } from 'rxjs';
import {
  type HighlightPosition,
  mergeOptionLabels,
  pickHighlightIndex,
  resolveSelectedRows,
  toggleSelectedId,
} from '../../lib/multi-select-selection';
import type { Option } from '../types';

/**
 * Async, debounced, searchable multi-select for many-to-many relationships
 * with many options (>500). Pure input/output. Host loads filtered options in
 * response to `searchChange`.
 *
 * `value` is the only selection state. The labels of ids that are not among
 * `options` (edit mode, a search that dropped them) come from `selected`; an id
 * with no known label renders as the raw id. A search or a page load never drops
 * a selected id.
 *
 * For sync multi-select (≤500 options), see `<au-multiple-search-select>`.
 *
 * @example
 * <au-async-multiple-search-select
 *   [inputId]="'tagIds'"
 *   [value]="form.controls.tagIds.value ?? []"
 *   [options]="tagOptions()"
 *   [selected]="initial()?.tags | toOptions:'{name}'"
 *   [loading]="tagsLoading()"
 *   [emptyMessage]="t('Aurora.NoResults')"
 *   (valueChange)="form.controls.tagIds.setValue($event)"
 *   (searchChange)="onTagSearch($event)"
 *   (touch)="form.controls.tagIds.markAsTouched()"
 * />
 */
@Component({
  selector: 'au-async-multiple-search-select',
  imports: [
    NgIcon,
    TranslocoDirective,
    HlmButtonImports,
    BrnCommandInput,
    HlmCommandImports,
    HlmInputGroupImports,
    HlmPopoverImports,
    HlmSeparatorImports,
    HlmSpinnerImports,
  ],
  providers: [provideIcons({ lucideCheck, lucideChevronsUpDown, lucideSearch, lucideX })],
  host: { class: 'block' },
  template: `
    <hlm-popover
      sideOffset="6"
      (closed)="onClosed()"
      (stateChanged)="onStateChanged($event, trigger)"
    >
      <button
        #trigger
        type="button"
        class="w-full justify-between font-normal"
        [attr.title]="triggerLabel() || null"
        [id]="inputId()"
        [disabled]="disabled()"
        hlmBtn
        hlmPopoverTrigger
        variant="outline"
      >
        <span
          class="truncate"
          [class.text-muted-foreground]="selectedRows().length === 0"
        >
          {{ triggerLabel() || placeholder() }}
        </span>
        <ng-icon
          name="lucideChevronsUpDown"
          class="opacity-50"
        />
      </button>
      <hlm-popover-content
        *hlmPopoverPortal
        class="min-w-72 p-0"
        [style.width.px]="panelWidth()"
      >
        <hlm-command
          [filter]="acceptAll"
          (searchChange)="onSearchChange($event)"
        >
          <div
            class="p-1 pb-0"
            data-slot="command-input-wrapper"
          >
            <ng-container *transloco="let clearT">
              <hlm-input-group
                class="bg-input/30 border-input/30 h-8! rounded-lg! shadow-none! *:data-[slot=input-group-addon]:pl-2!"
              >
                <input
                  #searchInput
                  class="w-full text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50"
                  [placeholder]="placeholder()"
                  brnCommandInput
                  data-slot="command-input"
                />

                <hlm-input-group-addon>
                  <ng-icon
                    name="lucideSearch"
                    class="shrink-0 text-[length:--spacing(4)] opacity-50"
                  />
                </hlm-input-group-addon>

                @if (search()) {
                  <hlm-input-group-addon align="inline-end">
                    <button
                      type="button"
                      class="bg-muted-foreground/30 text-foreground hover:bg-muted-foreground/50 flex size-5 items-center justify-center rounded-full text-xs transition-colors"
                      [attr.aria-label]="clearT('ClearSearch')"
                      (click)="clearSearch(searchInput)"
                      (keydown.enter)="$event.stopPropagation()"
                    >
                      <ng-icon name="lucideX" />
                    </button>
                  </hlm-input-group-addon>
                }
              </hlm-input-group>
            </ng-container>
          </div>
          <hlm-command-list
            #commandList
            [class.pt-1]="!selectedRows().length"
          >
            @if (selectedRows().length) {
              <ng-container *transloco="let t">
                <hlm-command-group [attr.aria-label]="t('SelectedOptions')">
                  <hlm-command-group-label>{{ t('SelectedOptions') }}</hlm-command-group-label>
                  @for (opt of selectedRows(); track opt.value) {
                    <button
                      class="text-left"
                      [attr.aria-checked]="true"
                      [value]="opt.value"
                      [disabled]="opt.disabled ?? false"
                      hlmCommandItem
                      (selected)="toggle(opt)"
                    >
                      <span
                        aria-hidden="true"
                        class="border-input bg-primary text-primary-foreground flex size-4 shrink-0 items-center justify-center rounded-sm border"
                      >
                        <ng-icon
                          name="lucideCheck"
                          size="0.75rem"
                        />
                      </span>
                      {{ opt.label }}
                    </button>
                  }
                </hlm-command-group>
              </ng-container>
            }
            @if (selectedRows().length && mainRows().length) {
              <hlm-separator class="my-1" />
            }
            @for (opt of mainRows(); track opt.value) {
              <button
                class="text-left"
                [attr.aria-checked]="false"
                [value]="opt.value"
                [disabled]="opt.disabled ?? false"
                hlmCommandItem
                (selected)="toggle(opt)"
              >
                <span
                  aria-hidden="true"
                  class="border-input flex size-4 shrink-0 items-center justify-center rounded-sm border"
                ></span>
                {{ opt.label }}
              </button>
            }
            @if (loading()) {
              <div
                aria-live="polite"
                class="flex justify-center py-2"
              >
                <hlm-spinner class="text-sm" />
              </div>
            } @else if (mainRows().length === 0) {
              <div hlmCommandEmpty>{{ emptyMessage() }}</div>
            }
            <div
              #loadMoreSentinel
              aria-hidden="true"
              class="h-1 w-full"
            ></div>
          </hlm-command-list>
        </hlm-command>
      </hlm-popover-content>
    </hlm-popover>
  `,
})
export class AsyncMultipleSearchSelect implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string[]>` and binds via `[formField]` (Signal Forms).
  // The legacy `[value]` + `(valueChange)` binding still works.
  readonly value = model<string[]>([]);
  readonly options = input<Option[]>([]);
  /** Labels of ids already in `value` (edit mode); they may be absent from `options`. */
  readonly selected = input<Option[]>([]);
  readonly loading = input<boolean>(false);
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('Search...');
  readonly disabled = input<boolean>(false);
  readonly emptyMessage = input<string>('No results');
  readonly debounce = input<number>(300);

  readonly searchChange = output<string>();
  readonly loadMore = output<void>();
  readonly touch = output<void>();

  private readonly commandList = viewChild<ElementRef<HTMLElement>>('commandList');
  private readonly command = viewChild(BrnCommand);

  protected readonly loadMoreSentinel = viewChild<ElementRef<HTMLElement>>('loadMoreSentinel');

  /** Rows in the selected group at the last render; turns the key manager index into a main-list position. */
  private selectedCount = 0;

  protected readonly panelWidth = signal<number | null>(null);

  /** The host owns the search; brain's own filter would also hide the selected group. */
  protected readonly acceptAll = () => true;

  private readonly knownOptions = linkedSignal<
    { selected: Option[]; options: Option[]; value: string[] },
    Map<string, Option>
  >({
    source: () => ({ selected: this.selected(), options: this.options(), value: this.value() }),
    computation: (source, previous) =>
      mergeOptionLabels(
        previous?.value ?? new Map(),
        source.selected,
        source.options,
        source.value,
      ),
  });

  protected readonly selectedRows = computed(() =>
    resolveSelectedRows(this.value(), this.knownOptions()),
  );

  protected readonly triggerLabel = computed(() =>
    this.selectedRows()
      .map((row) => row.label)
      .join(', '),
  );

  protected readonly mainRows = computed(() => {
    const ids = new Set(this.value());
    return this.options().filter((o) => !ids.has(o.value));
  });

  private readonly search$ = new Subject<{ text: string; immediate: boolean }>();
  protected readonly search = signal('');
  /** Last text the host was told about; `''` means its list is unfiltered. */
  private emittedSearch = '';

  constructor() {
    // WHY: the command scrolls its first row into view when the panel opens (brain has no option
    // to disable it), which pushes the "Selected options" header out of sight. The reset runs in
    // the read phase, after brain's own afterNextRender activation.
    effect(() => {
      const list = this.commandList()?.nativeElement;
      if (!list) return;
      afterNextRender(
        {
          read: () => {
            list.scrollTop = 0;
          },
        },
        { injector: this.injector },
      );
    });

    // WHY: `acceptAll` keeps every row visible, so brain never moves the highlight when the search
    // changes: after each search (and on open) it goes to the first match of the main list while
    // searching, else to the first row overall.
    effect(() => {
      const command = this.command();
      if (!command) return;
      this.search();
      afterNextRender(
        { write: () => this.highlightFirstRow(command) },
        { injector: this.injector },
      );
    });

    // WHY: the active row is always an eligible one (enabled and, while searching, a main-list
    // row). When the rows change (a toggle, the host replacing or appending options) an eligible
    // active row stays; a destroyed or ineligible one would swallow Enter or act on a selected
    // row, so the highlight moves to the main-list row that took its place.
    effect(() => {
      const command = this.command();
      if (!command) return;
      this.selectedRows();
      this.mainRows();
      afterNextRender(
        { write: () => this.keepActiveRowAlive(command) },
        { injector: this.injector },
      );
    });

    // Sentinel is rendered inside the popover portal; it (re)mounts every time
    // the dropdown opens. The effect re-runs when the viewChild signal changes
    // and rewires the IntersectionObserver against the new sentinel.
    effect((onCleanup) => {
      const sentinel = this.loadMoreSentinel()?.nativeElement;
      if (!sentinel) return;
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && this.options().length > 0) {
              this.loadMore.emit();
            }
          }
        },
        { root: sentinel.parentElement, rootMargin: '0px', threshold: 0.1 },
      );
      observer.observe(sentinel);
      onCleanup(() => observer.disconnect());
    });
  }

  ngOnInit(): void {
    this.search$
      .pipe(
        debounce(({ immediate }) => (immediate ? of(0) : timer(this.debounce()))),
        map(({ text }) => text),
        filter((text) => text !== this.emittedSearch),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((text) => {
        this.emittedSearch = text;
        this.searchChange.emit(text);
      });
  }

  private highlightFirstRow(command: BrnCommand): void {
    command.keyManager.setActiveItem(
      pickHighlightIndex(this.rows(command), this.value(), this.search() !== ''),
    );
    this.selectedCount = this.selectedRows().length;
  }

  private keepActiveRowAlive(command: BrnCommand): void {
    const { activeItem, activeItemIndex } = command.keyManager;
    if (!activeItem) return this.highlightFirstRow(command);
    const rows = this.rows(command);
    const searching = this.search() !== '';
    const selectedIds = new Set(this.value());
    const alive = command.items().includes(activeItem);
    if (alive && !activeItem.disabled && !(searching && selectedIds.has(activeItem.value()))) {
      this.selectedCount = this.selectedRows().length;
      return;
    }
    // The old index still counts the selected group as it was before this render.
    const former = activeItemIndex ?? 0;
    const position: HighlightPosition =
      former < this.selectedCount
        ? { list: 'selected', index: former }
        : { list: 'main', index: former - this.selectedCount };
    command.keyManager.setActiveItem(pickHighlightIndex(rows, this.value(), searching, position));
    this.selectedCount = this.selectedRows().length;
  }

  private rows(command: BrnCommand) {
    return command.items().map((item) => ({ value: item.value(), disabled: item.disabled }));
  }

  protected toggle(option: Option): void {
    this.value.set(toggleSelectedId(this.value(), option.value));
  }

  protected onStateChanged(state: unknown, trigger: HTMLElement): void {
    if (state === 'open') this.panelWidth.set(trigger.offsetWidth);
  }

  protected onSearchChange(value: string): void {
    this.search.set(value);
    this.search$.next({ text: value, immediate: false });
  }

  // A clear is one discrete action, not a keystroke burst: the host hears it without the debounce.
  protected clearSearch(input: HTMLInputElement): void {
    this.command()?.search.set('');
    this.search$.next({ text: '', immediate: true });
    input.focus();
  }

  // The command (and its search box) is destroyed on close, but the host keeps the filtered
  // options: tell it the search is empty again, skipping the debounce and any pending text.
  protected onClosed(): void {
    this.touch.emit();
    if (this.search() === '' && this.emittedSearch === '') return;
    this.search.set('');
    this.search$.next({ text: '', immediate: true });
  }
}
