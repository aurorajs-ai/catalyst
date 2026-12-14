import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideChevronsUpDown, lucideSearch, lucideX } from '@ng-icons/lucide';
import { BrnCommand, BrnCommandInput } from '@spartan-ng/brain/command';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCommandImports } from '@spartan-ng/helm/command';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import {
  type HighlightPosition,
  mergeOptionLabels,
  pickHighlightIndex,
  resolveSelectedRows,
  toggleSelectedId,
  unselectedMatching,
} from '../../lib/multi-select-selection';
import type { Option } from '../types';

/** An option that may declare the section header it is rendered under. */
export type MultipleSearchSelectOption = Option & { group?: string };

/**
 * Synchronous, searchable multi-select for many-to-many relationships with a
 * medium catalog (20–500 options) preloaded by the route resolver. Filter is
 * client-side, over the unselected options only.
 *
 * `value` is the only selection state. The labels of ids that are not among
 * `options` (edit mode, a truncated catalog) come from `selected`; an id with no
 * known label renders as the raw id. Changing `options` never drops a selected id.
 *
 * When at least one option declares a `group`, the main list renders one labelled section per
 * group (ungrouped options first, without header). Without groups it renders flat.
 *
 * For server-side search (>500 options), see `<au-async-multiple-search-select>`.
 *
 * @example
 * <au-multiple-search-select
 *   [inputId]="'tagIds'"
 *   [value]="form.controls.tagIds.value ?? []"
 *   [options]="tagOptions()"
 *   [selected]="initial()?.tags | toOptions:'{name}'"
 *   [emptyMessage]="t('Aurora.NoResults')"
 *   (valueChange)="form.controls.tagIds.setValue($event)"
 *   (touch)="form.controls.tagIds.markAsTouched()"
 * />
 */
@Component({
  selector: 'au-multiple-search-select',
  imports: [
    NgIcon,
    TranslocoDirective,
    HlmButtonImports,
    BrnCommandInput,
    HlmCommandImports,
    HlmInputGroupImports,
    HlmPopoverImports,
    HlmSeparatorImports,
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
          [(search)]="search"
          [filter]="acceptAll"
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
            @if (sections(); as grouped) {
              @for (section of grouped; track section.group) {
                <hlm-command-group [attr.aria-label]="section.group || null">
                  @if (section.group) {
                    <hlm-command-group-label>{{ section.group }}</hlm-command-group-label>
                  }
                  @for (opt of section.options; track opt.value) {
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
                </hlm-command-group>
              }
            } @else {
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
            }
            @if (mainRows().length === 0) {
              <div hlmCommandEmpty>{{ emptyMessage() }}</div>
            }
          </hlm-command-list>
        </hlm-command>
      </hlm-popover-content>
    </hlm-popover>
  `,
})
export class MultipleSearchSelect {
  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string[]>` and binds via `[formField]` (Signal Forms).
  // The legacy `[value]` + `(valueChange)` binding still works.
  readonly value = model<string[]>([]);
  readonly options = input<MultipleSearchSelectOption[]>([]);
  /** Labels of ids already in `value` (edit mode); they may be absent from `options`. */
  readonly selected = input<Option[]>([]);
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('Search...');
  readonly disabled = input<boolean>(false);
  readonly emptyMessage = input<string>('No results');

  readonly touch = output<void>();

  private readonly injector = inject(Injector);
  private readonly commandList = viewChild<ElementRef<HTMLElement>>('commandList');
  private readonly command = viewChild(BrnCommand);

  protected readonly search = signal('');
  /** Rows in the selected group at the last render; turns the key manager index into a main-list position. */
  private selectedCount = 0;

  protected readonly panelWidth = signal<number | null>(null);

  /** Brain's own filter would also hide the selected group; this component filters the main list. */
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

  protected readonly mainRows = computed(() =>
    unselectedMatching(this.options(), this.value(), this.search()),
  );

  /** Sections in order of first appearance, ungrouped first; `null` keeps the flat list. */
  protected readonly sections = computed(() => {
    const rows = this.mainRows();
    if (!this.options().some((o) => o.group)) return null;
    const bySection = new Map<string, MultipleSearchSelectOption[]>();
    for (const opt of rows) {
      const group = opt.group ?? '';
      bySection.set(group, [...(bySection.get(group) ?? []), opt]);
    }
    const sections = [...bySection].map(([group, opts]) => ({ group, options: opts }));
    return sections.sort((a, b) => Number(!!a.group) - Number(!!b.group));
  });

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

  protected clearSearch(input: HTMLInputElement): void {
    this.search.set('');
    input.focus();
  }

  protected onClosed(): void {
    this.search.set('');
    this.touch.emit();
  }
}
