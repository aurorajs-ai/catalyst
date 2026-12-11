import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import type { Option } from '../types';

/**
 * Async, debounced, searchable single-select for many-to-one relationships
 * with many options (>500). Pure input/output — no `ControlValueAccessor`, no
 * `FormControl` as input. Host is responsible for loading options in response
 * to `searchChange` (typically via `useGraphqlPaginate` + a fetcher).
 *
 * For multi-select, see `<au-async-multiple-search-select>`.
 *
 * @example
 * <au-async-search-select
 *   [inputId]="'clientId'"
 *   [value]="form.controls.clientId.value"
 *   [options]="clientOptions()"
 *   [loading]="clientsLoading()"
 *   [emptyMessage]="t('Aurora.NoResults')"
 *   (valueChange)="form.controls.clientId.setValue($event)"
 *   (searchChange)="onClientSearch($event)"
 *   (touch)="form.controls.clientId.markAsTouched()"
 * />
 */
@Component({
  selector: 'au-async-search-select',
  imports: [HlmComboboxImports, HlmSpinnerImports],
  host: { class: 'block' },
  template: `
    <hlm-combobox
      class="w-full"
      [value]="selectedOption()"
      [disabled]="disabled()"
      [filter]="noopFilter"
      [autoHighlight]="false"
      [itemToString]="optionToString"
      [isItemEqualToValue]="optionEqual"
      (valueChange)="onComboboxValueChange($event)"
      (searchChange)="onComboboxSearchChange($event)"
      (closed)="touch.emit()"
    >
      <hlm-combobox-input
        [inputId]="inputId()"
        [placeholder]="placeholder()"
        [showClear]="showClear()"
      />
      <hlm-combobox-content *hlmComboboxPortal>
        <hlm-combobox-empty>{{ emptyMessage() }}</hlm-combobox-empty>
        <div hlmComboboxList>
          @for (opt of options(); track opt.value) {
            <hlm-combobox-item
              [value]="opt"
              [disabled]="opt.disabled ?? false"
            >
              {{ opt.label }}
            </hlm-combobox-item>
          }
          @if (loading()) {
            <div
              aria-live="polite"
              class="flex justify-center py-2"
            >
              <hlm-spinner class="text-sm" />
            </div>
          }
          <div
            #loadMoreSentinel
            aria-hidden="true"
            class="h-1 w-full"
          ></div>
        </div>
      </hlm-combobox-content>
    </hlm-combobox>
  `,
})
export class AsyncSearchSelect implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string | null>` and binds via `[formField]` (Signal
  // Forms). The legacy `[value]` + `(valueChange)` binding still works.
  readonly value = model<string | null>(null);
  readonly options = input<Option[]>([]);
  readonly loading = input<boolean>(false);
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('Search...');
  readonly disabled = input<boolean>(false);
  readonly emptyMessage = input<string>('No results');
  readonly debounce = input<number>(300);
  // Opt-in clear button, for nullable relations whose value the user must be able to unset.
  readonly showClear = input<boolean, unknown>(false, { transform: booleanAttribute });

  readonly searchChange = output<string>();
  readonly loadMore = output<void>();
  readonly touch = output<void>();
  /** Every pick of the user, also the option already selected (`value` does not emit then). */
  readonly selected = output<string | null>();

  protected readonly loadMoreSentinel = viewChild<ElementRef<HTMLElement>>('loadMoreSentinel');

  // The host replaces `options` on every search, so a picked option can leave the list (e.g. it
  // only existed in the results of a search); its label must survive that.
  private readonly pickedOption = signal<Option | null>(null);

  protected readonly selectedOption = computed<Option | null>(() => {
    const current = this.value();
    if (current === null) return null;
    const picked = this.pickedOption();
    const match =
      this.options().find((o) => o.value === current) ??
      (picked?.value === current ? picked : undefined);
    // A copy, never the option itself: the combobox emits only when the picked option is not the
    // one it already holds (`Object.is`), and picking the current option must still reach `selected`.
    return match ? { ...match } : null;
  });

  // Disable client-side filter — host loads filtered options via searchChange.
  protected readonly noopFilter = () => true;
  protected readonly optionToString = (opt: Option | null) => opt?.label ?? '';
  protected readonly optionEqual = (a: Option | null, b: Option | null | undefined) =>
    a?.value === b?.value;

  private readonly search$ = new Subject<string>();

  constructor() {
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
        debounceTime(this.debounce()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((value) => this.searchChange.emit(value));
  }

  protected onComboboxValueChange(option: Option | null | undefined): void {
    this.pickedOption.set(option ?? null);
    this.value.set(option?.value ?? null);
    this.selected.emit(option?.value ?? null);
  }

  protected onComboboxSearchChange(value: string): void {
    this.search$.next(value);
  }
}
