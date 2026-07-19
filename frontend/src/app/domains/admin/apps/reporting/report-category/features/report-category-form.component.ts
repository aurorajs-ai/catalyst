/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ColorPickerImports, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type ReportingReportCategory } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-report-category-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    ColorPickerImports,
  ],
  providers: [provideTranslocoScope('reporting')],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <form
        id="report-category-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('reporting.report-category.Name') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="name"
            aria-required="true"
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="color"
          >
            {{ t('reporting.report-category.Color') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-color-picker
            [formField]="signalForm.color"
            inputId="color"
          />
          @for (error of signalForm.color().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class ReportCategoryFormComponent {
  // inputs
  readonly initial = input<ReportingReportCategory | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<ReportingReportCategory>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
    color: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
      color: init?.color ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    required(path.color);
    maxLength(path.color, 8);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ReportingReportCategory);
    });
  }
}
