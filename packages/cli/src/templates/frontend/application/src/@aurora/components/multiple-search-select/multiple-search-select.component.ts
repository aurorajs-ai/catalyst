import { Component, computed, input, model, output } from '@angular/core';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import type { Option } from '../types';

/** An option that may declare the section header it is rendered under. */
export type MultipleSearchSelectOption = Option & { group?: string };

/**
 * Synchronous, searchable multi-select for many-to-many relationships with a
 * medium catalog (20–500 options) preloaded by the route resolver. Filter is
 * client-side via Spartan's default combobox filter.
 *
 * When at least one option declares a `group`, the list renders one labelled section per
 * group (ungrouped options first, without header). Without groups it renders flat.
 *
 * For server-side search (>500 options), see `<au-async-multiple-search-select>`.
 *
 * @example
 * <au-multiple-search-select
 *   [inputId]="'tagIds'"
 *   [value]="form.controls.tagIds.value ?? []"
 *   [options]="tagOptions()"
 *   [emptyMessage]="t('Aurora.NoResults')"
 *   (valueChange)="form.controls.tagIds.setValue($event)"
 *   (touch)="form.controls.tagIds.markAsTouched()"
 * />
 */
@Component({
  selector: 'au-multiple-search-select',
  imports: [HlmComboboxImports],
  host: { class: 'block' },
  template: `
    <hlm-combobox-multiple
      class="w-full"
      [value]="selectedOptions()"
      [disabled]="disabled()"
      [itemToString]="optionToString"
      [isItemEqualToValue]="optionEqual"
      (valueChange)="onValueChange($event)"
      (closed)="touch.emit()"
    >
      <hlm-combobox-chips class="w-full">
        <ng-template
          hlmComboboxValues
          let-values
        >
          @for (selected of values; track selected.value) {
            <hlm-combobox-chip [value]="selected">{{ selected.label }}</hlm-combobox-chip>
          }
        </ng-template>
        <input
          [id]="inputId()"
          [placeholder]="placeholder()"
          hlmComboboxChipInput
        />
      </hlm-combobox-chips>
      <hlm-combobox-content *hlmComboboxPortal>
        <hlm-combobox-empty>{{ emptyMessage() }}</hlm-combobox-empty>
        <div hlmComboboxList>
          @if (sections(); as grouped) {
            @for (section of grouped; track section.group) {
              <div hlmComboboxGroup>
                @if (section.group) {
                  <div hlmComboboxLabel>{{ section.group }}</div>
                }
                @for (opt of section.options; track opt.value) {
                  <hlm-combobox-item
                    [value]="opt"
                    [disabled]="opt.disabled ?? false"
                  >
                    {{ opt.label }}
                  </hlm-combobox-item>
                }
              </div>
            }
          } @else {
            @for (opt of options(); track opt.value) {
              <hlm-combobox-item
                [value]="opt"
                [disabled]="opt.disabled ?? false"
              >
                {{ opt.label }}
              </hlm-combobox-item>
            }
          }
        </div>
      </hlm-combobox-content>
    </hlm-combobox-multiple>
  `,
})
export class MultipleSearchSelect {
  // `value` is a `model()` so this component satisfies the structural
  // `FormValueControl<string[]>` and binds via `[formField]` (Signal Forms).
  // The legacy `[value]` + `(valueChange)` binding still works.
  readonly value = model<string[]>([]);
  readonly options = input<MultipleSearchSelectOption[]>([]);
  readonly inputId = input<string>('');
  readonly placeholder = input<string>('Search...');
  readonly disabled = input<boolean>(false);
  readonly emptyMessage = input<string>('No results');

  readonly touch = output<void>();

  protected readonly selectedOptions = computed<Option[]>(() => {
    const ids = this.value();
    return this.options().filter((o) => ids.includes(o.value));
  });

  /** Sections in order of first appearance, ungrouped first; `null` keeps the flat list. */
  protected readonly sections = computed(() => {
    const options = this.options();
    if (!options.some((o) => o.group)) return null;
    const bySection = new Map<string, MultipleSearchSelectOption[]>();
    for (const opt of options) {
      const group = opt.group ?? '';
      bySection.set(group, [...(bySection.get(group) ?? []), opt]);
    }
    const sections = [...bySection].map(([group, opts]) => ({ group, options: opts }));
    return sections.sort((a, b) => Number(!!a.group) - Number(!!b.group));
  });

  protected readonly optionToString = (opt: Option | null) => opt?.label ?? '';
  protected readonly optionEqual = (a: Option | null, b: Option | null | undefined) =>
    a?.value === b?.value;

  protected onValueChange(options: Option[] | null | undefined): void {
    this.value.set((options ?? []).map((o) => o.value));
  }
}
