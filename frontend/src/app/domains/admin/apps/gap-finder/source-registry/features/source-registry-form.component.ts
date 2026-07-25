/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type GapFinderSourceRegistry } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-source-registry-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
    HlmSelectImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="source-registry-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('gap-finder.source-registry.Code') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="code"
            aria-required="true"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('gap-finder.source-registry.IsActive') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="lastHealthcheck"
          >
            {{ t('gap-finder.source-registry.LastHealthcheck') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.lastHealthcheck"
            inputId="lastHealthcheck"
          />
          @for (error of signalForm.lastHealthcheck().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="lastLatencyMs"
          >
            {{ t('gap-finder.source-registry.LastLatencyMs') }}
          </label>
          <input
            id="lastLatencyMs"
            type="number"
            [formField]="signalForm.lastLatencyMs"
            step="1"
            hlmInput
          />
          @for (error of signalForm.lastLatencyMs().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="health"
          >
            {{ t('gap-finder.source-registry.Health') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.health">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="health"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.source-registry.Health.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="HEALTHY">
                {{ t('gap-finder.source-registry.Health.HEALTHY') }}
              </hlm-select-item>
              <hlm-select-item value="DEGRADED">
                {{ t('gap-finder.source-registry.Health.DEGRADED') }}
              </hlm-select-item>
              <hlm-select-item value="DOWN">
                {{ t('gap-finder.source-registry.Health.DOWN') }}
              </hlm-select-item>
              <hlm-select-item value="UNKNOWN">
                {{ t('gap-finder.source-registry.Health.UNKNOWN') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.health().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SourceRegistryFormComponent {
  // inputs
  readonly initial = input<GapFinderSourceRegistry | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderSourceRegistry>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    code: string;
    capabilities: string | null;
    isActive: boolean;
    lastHealthcheck: string | null;
    lastLatencyMs: number | null;
    health: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      capabilities: init?.capabilities ?? null,
      isActive: init?.isActive ?? false,
      lastHealthcheck: init?.lastHealthcheck ?? null,
      lastLatencyMs: init?.lastLatencyMs ?? null,
      health: init?.health ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    required(path.capabilities);
    required(path.health);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderSourceRegistry);
    });
  }
}
