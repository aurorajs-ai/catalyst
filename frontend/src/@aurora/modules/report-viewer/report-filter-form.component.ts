import { Component, effect, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { reportDateRange } from './report-date-range';
import type { FilterDescriptor, ReportFilter } from './report-viewer.types';

/**
 * Generic filter form component, driven entirely by `filterDescriptors` — no
 * hardcoded field names. The only widget today is `dateRange` (design D4): two
 * day pickers converted to instants in the user's own timezone via
 * `reportDateRange`. A widget comes back as one enum value + one form branch +
 * one operator-map entry when a new case appears (design D4/D5).
 */
@Component({
  selector: 'au-report-filter-form',
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
  ],
  providers: [provideTranslocoScope('reporting')],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <form
        class="flex flex-wrap items-end gap-3"
        [formGroup]="form"
        (ngSubmit)="onApply()"
      >
        @for (desc of filterDescriptors(); track desc.id) {
          <!-- w-auto cancels the w-full of HlmField: this form is a wrapping flex
               toolbar, and full-width fields would put one filter per row. gap-1
               keeps the established density instead of the gap-3 default. -->
          <hlm-field
            class="w-auto min-w-[160px] gap-1"
            [attr.data-field]="desc.id"
          >
            <label
              [for]="desc.id + '_from'"
              hlmFieldLabel
            >
              {{ desc.label }}
            </label>

            @switch (desc.widget) {
              @case ('dateRange') {
                <div class="flex items-center gap-1">
                  <input
                    type="date"
                    class="h-8 text-sm"
                    [attr.aria-label]="desc.label + ' desde'"
                    [id]="desc.id + '_from'"
                    [formControlName]="desc.id + '_from'"
                    hlmInput
                  />
                  <span class="text-muted-foreground text-xs">–</span>
                  <input
                    type="date"
                    class="h-8 text-sm"
                    [attr.aria-label]="desc.label + ' hasta'"
                    [id]="desc.id + '_to'"
                    [formControlName]="desc.id + '_to'"
                    hlmInput
                  />
                </div>
              }
            }
          </hlm-field>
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
  readonly filtersChange = output<ReportFilter[]>();

  private readonly fb = new FormBuilder();
  form: FormGroup = this.fb.group({});

  constructor() {
    // Rebuild form group whenever descriptors change
    effect(() => {
      const descriptors = this.filterDescriptors();
      const controls: Record<string, unknown> = {};
      for (const desc of descriptors) {
        controls[`${desc.id}_from`] = [''];
        controls[`${desc.id}_to`] = [''];
      }
      this.form = this.fb.group(controls);
    });
  }

  onApply(): void {
    const raw = this.form.value as Record<string, string>;
    const filters: ReportFilter[] = [];

    for (const desc of this.filterDescriptors()) {
      if (desc.widget === 'dateRange') {
        const range = reportDateRange(raw[`${desc.id}_from`] ?? '', raw[`${desc.id}_to`] ?? '');
        if (range) {
          filters.push({ id: desc.id, operator: 'within', value: range });
        }
      }
    }

    this.filtersChange.emit(filters);
  }
}
