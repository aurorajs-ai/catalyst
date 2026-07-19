/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { DatePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { type GapFinderPositionEvent } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-position-event-form-embed',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    DatePicker,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="position-event-form-embed"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="kind"
          >
            {{ t('gap-finder.position-event.Kind') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.kind">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="kind"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.position-event.Kind.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="ENTRY">
                {{ t('gap-finder.position-event.Kind.ENTRY') }}
              </hlm-select-item>
              <hlm-select-item value="ADD">
                {{ t('gap-finder.position-event.Kind.ADD') }}
              </hlm-select-item>
              <hlm-select-item value="TRIM">
                {{ t('gap-finder.position-event.Kind.TRIM') }}
              </hlm-select-item>
              <hlm-select-item value="EXIT">
                {{ t('gap-finder.position-event.Kind.EXIT') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.kind().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="eventDate"
          >
            {{ t('gap-finder.position-event.EventDate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.eventDate"
            inputId="eventDate"
          />
          @for (error of signalForm.eventDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="price"
          >
            {{ t('gap-finder.position-event.Price') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="price"
            aria-required="true"
            type="number"
            [formField]="signalForm.price"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.price().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="quantity"
          >
            {{ t('gap-finder.position-event.Quantity') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="quantity"
            aria-required="true"
            type="number"
            [formField]="signalForm.quantity"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.quantity().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PositionEventFormEmbedComponent {
  // inputs
  readonly initial = input<GapFinderPositionEvent | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

  // outputs
  readonly save = output<GapFinderPositionEvent>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    kind: string | null;
    eventDate: string | null;
    price: number | null;
    quantity: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      kind: init?.kind ?? null,
      eventDate: init?.eventDate ?? null,
      price: init?.price ?? null,
      quantity: init?.quantity ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.kind);
    required(path.eventDate);
    required(path.price);
    required(path.quantity);
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      const payload = {
        ...this.model(),
        positionId: this.parentValue(),
      } as unknown as GapFinderPositionEvent;
      this.save.emit(payload);
    });
  }
}
