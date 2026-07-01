import { Component, effect, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import type { AppliedFilters, FilterDescriptor } from './report-viewer.types';

/**
 * Generic filter form component (T12).
 *
 * Accepts `[filterDescriptors]` and emits `(filtersChange)` with `AppliedFilters`.
 * No hardcoded field names — driven entirely by the descriptor array.
 *
 * Widget types:
 *  - `text`: plain text input
 *  - `select`: select dropdown (options from descriptor)
 *  - `date-range`: two date inputs (from / to)
 */
@Component({
  selector: 'au-report-filter-form',
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
  ],
  providers: [provideTranslocoScope('reporting')],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <form
        class="flex flex-wrap items-end gap-3"
        [formGroup]="form"
        (ngSubmit)="onApply()"
      >
        @for (desc of filterDescriptors(); track desc.field) {
          <div
            class="flex min-w-[160px] flex-col gap-1"
            [attr.data-field]="desc.field"
          >
            <label
              [for]="desc.field"
              hlmLabel
            >
              {{ desc.label }}
            </label>

            @switch (desc.widget) {
              @case ('text') {
                <input
                  type="text"
                  class="h-8 text-sm"
                  [id]="desc.field"
                  [formControlName]="desc.field"
                  hlmInput
                />
              }
              @case ('select') {
                <select
                  class="h-8 text-sm"
                  [id]="desc.field"
                  [formControlName]="desc.field"
                  hlmInput
                >
                  <option value="">—</option>
                  @for (opt of desc.options ?? []; track opt.value) {
                    <option [value]="opt.value">{{ opt.label }}</option>
                  }
                </select>
              }
              @case ('date-range') {
                <div class="flex items-center gap-1">
                  <input
                    type="date"
                    class="h-8 text-sm"
                    [attr.aria-label]="desc.label + ' desde'"
                    [id]="desc.field + '_from'"
                    [formControlName]="desc.field + '_from'"
                    hlmInput
                  />
                  <span class="text-muted-foreground text-xs">–</span>
                  <input
                    type="date"
                    class="h-8 text-sm"
                    [attr.aria-label]="desc.label + ' hasta'"
                    [id]="desc.field + '_to'"
                    [formControlName]="desc.field + '_to'"
                    hlmInput
                  />
                </div>
              }
            }
          </div>
        }

        <button
          data-testid="apply-btn"
          type="submit"
          class="self-end"
          hlmBtn
          size="sm"
        >
          {{ t('reporting.Apply') }}
        </button>
      </form>
    </ng-container>
  `,
})
export class ReportFilterFormComponent {
  readonly filterDescriptors = input<FilterDescriptor[]>([]);
  readonly filtersChange = output<AppliedFilters>();

  private readonly fb = new FormBuilder();
  form: FormGroup = this.fb.group({});

  constructor() {
    // Rebuild form group whenever descriptors change
    effect(() => {
      const descriptors = this.filterDescriptors();
      const controls: Record<string, unknown> = {};
      for (const desc of descriptors) {
        if (desc.widget === 'date-range') {
          controls[`${desc.field}_from`] = [''];
          controls[`${desc.field}_to`] = [''];
        } else {
          controls[desc.field] = [''];
        }
      }
      this.form = this.fb.group(controls);
    });
  }

  onApply(): void {
    const raw = this.form.value as Record<string, unknown>;
    const filters: AppliedFilters = {};

    for (const desc of this.filterDescriptors()) {
      if (desc.widget === 'date-range') {
        const from = raw[`${desc.field}_from`];
        const to = raw[`${desc.field}_to`];
        if (from || to) {
          filters[desc.field] = { from, to };
        }
      } else {
        const val = raw[desc.field];
        // Always include the field even if empty, so callers know it was cleared
        filters[desc.field] = val ?? '';
      }
    }

    this.filtersChange.emit(filters);
  }
}
