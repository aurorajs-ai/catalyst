import { booleanAttribute, Component, computed, input, model, output } from '@angular/core';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import type { Option } from '../types';

/**
 * Synchronous, searchable single-select for many-to-one relationships with a
 * medium catalog (20–500 options) preloaded by the route resolver. Filter is
 * client-side via Spartan's default combobox filter — no debounce, no fetch.
 *
 * For multi-select, see `<au-multiple-search-select>`.
 * For server-side search (>500 options), see `<au-async-search-select>`.
 *
 * Signal Forms (native): bind the field with `[formField]` — `value` is a
 * `model()`, so the component satisfies `FormValueControl<string | null>`.
 *
 * @example
 * <au-search-select
 *   inputId="clientId"
 *   [formField]="form.clientId"
 *   [options]="clientOptions()"
 *   [emptyMessage]="t('Aurora.NoResults')"
 * />
 */
@Component({
  selector: 'au-search-select',
  imports: [HlmComboboxImports],
  host: { class: 'block' },
  template: `
    <hlm-combobox
      class="w-full"
      [value]="selectedOption()"
      [disabled]="disabled()"
      [itemToString]="optionToString"
      [isItemEqualToValue]="optionEqual"
      (valueChange)="onValueChange($event)"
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
        </div>
      </hlm-combobox-content>
    </hlm-combobox>
  `,
})
export class SearchSelect {
  // `value` is a `model()` so this component satisfies Angular's structural
  // `FormValueControl<string | null>` and binds via `[formField]` (Signal
  // Forms). The legacy `[value]` + `(valueChange)` binding still works — a
  // model is exactly that input/output pair.
  readonly value = model<string | null>(null);
  readonly options = input<Option[]>([]);
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('Search...');
  readonly disabled = input<boolean>(false);
  readonly emptyMessage = input<string>('No results');
  // Opt-in clear button, for nullable relations whose value the user must be able to unset.
  readonly showClear = input<boolean, unknown>(false, { transform: booleanAttribute });

  readonly touch = output<void>();
  /** Every pick of the user, also the option already selected (`value` does not emit then). */
  readonly selected = output<string | null>();

  protected readonly selectedOption = computed<Option | null>(() => {
    const current = this.value();
    if (current === null) return null;
    const match = this.options().find((o) => o.value === current);
    // A copy, never the option itself: the combobox emits only when the picked option is not the
    // one it already holds (`Object.is`), and picking the current option must still reach `selected`.
    return match ? { ...match } : null;
  });

  protected readonly optionToString = (opt: Option | null) => opt?.label ?? '';
  protected readonly optionEqual = (a: Option | null, b: Option | null | undefined) =>
    a?.value === b?.value;

  protected onValueChange(option: Option | null | undefined): void {
    this.value.set(option?.value ?? null);
    this.selected.emit(option?.value ?? null);
  }
}
