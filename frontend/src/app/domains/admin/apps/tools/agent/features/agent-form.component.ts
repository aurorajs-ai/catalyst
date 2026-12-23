/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, min, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type ToolsAgent } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-agent-form',
  imports: [FormField, TranslocoDirective, ValidationMessagePipe, HlmFieldImports, HlmInputImports],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="agent-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.agent.Threshold') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="threshold"
            aria-required="true"
            type="number"
            [formField]="signalForm.threshold"
            step="1"
            hlmInput
          />
          @for (error of signalForm.threshold().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
          <p hlmFieldDescription>{{ t('tools.agent.ThresholdHelp') }}</p>
        </hlm-field>
        <hlm-field class="col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.agent.MonthlyTokenLimit') }}
          </label>
          <input
            id="monthlyTokenLimit"
            type="number"
            [formField]="signalForm.monthlyTokenLimit"
            step="1"
            hlmInput
          />
          @for (error of signalForm.monthlyTokenLimit().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AgentFormComponent {
  // inputs
  readonly initial = input<ToolsAgent | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();

  // outputs
  readonly save = output<ToolsAgent>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    threshold: number | null;
    monthlyTokenLimit: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      threshold: init?.threshold ?? 0,
      monthlyTokenLimit: init?.monthlyTokenLimit ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.threshold);
    // #region AI customizations
    min(path.threshold, 0);
    min(path.monthlyTokenLimit, 0);
    // #endregion
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ToolsAgent);
    });
  }
}
