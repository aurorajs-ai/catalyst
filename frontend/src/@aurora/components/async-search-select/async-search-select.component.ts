import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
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
 *   [value]="form.controls.clientId.value"
 *   [options]="clientOptions()"
 *   [loading]="clientsLoading()"
 *   [emptyMessage]="t('Aurora.NoResults')"
 *   (valueChange)="form.controls.clientId.setValue($event)"
 *   (searchChange)="onClientSearch($event)"
 *   (touched)="form.controls.clientId.markAsTouched()"
 * />
 */
@Component({
  selector: 'au-async-search-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HlmComboboxImports, HlmSpinnerImports],
  host: { class: 'block' },
  template: `
    <hlm-combobox
      class="w-full"
      [value]="selectedOption()"
      [disabled]="disabled()"
      [filter]="noopFilter"
      [itemToString]="optionToString"
      [isItemEqualToValue]="optionEqual"
      (valueChange)="onComboboxValueChange($event)"
      (searchChange)="onComboboxSearchChange($event)"
      (closed)="touched.emit()"
    >
      <hlm-combobox-input [placeholder]="placeholder()" />
      <hlm-combobox-content *hlmComboboxPortal>
        @if (loading()) {
          <hlm-combobox-status>
            <hlm-spinner class="text-sm" />
          </hlm-combobox-status>
        } @else {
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
          </div>
        }
      </hlm-combobox-content>
    </hlm-combobox>

    @if (errorMessage(); as err) {
      <p class="text-destructive mt-1 text-xs">{{ err }}</p>
    }
  `,
})
export class AsyncSearchSelectComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly value = input<string | null>(null);
  readonly options = input<Option[]>([]);
  readonly loading = input<boolean>(false);
  readonly placeholder = input<string>('Search...');
  readonly disabled = input<boolean>(false);
  readonly emptyMessage = input<string>('No results');
  readonly errorMessage = input<string | null>(null);
  readonly debounce = input<number>(300);

  readonly valueChange = output<string | null>();
  readonly searchChange = output<string>();
  readonly touched = output<void>();

  protected readonly selectedOption = computed<Option | null>(() => {
    const current = this.value();
    if (current === null) return null;
    return this.options().find((o) => o.value === current) ?? null;
  });

  // Disable client-side filter — host loads filtered options via searchChange.
  protected readonly noopFilter = () => true;
  protected readonly optionToString = (opt: Option | null) => opt?.label ?? '';
  protected readonly optionEqual = (a: Option | null, b: Option | null) => a?.value === b?.value;

  private readonly search$ = new Subject<string>();

  ngOnInit(): void {
    this.search$
      .pipe(
        debounceTime(this.debounce()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((value) => this.searchChange.emit(value));
  }

  protected onComboboxValueChange(option: Option | null): void {
    this.valueChange.emit(option?.value ?? null);
  }

  protected onComboboxSearchChange(value: string): void {
    this.search$.next(value);
  }
}
