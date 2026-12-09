/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type ToolsAssistantUsage } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-assistant-usage-form',
  imports: [FormField, TranslocoDirective, ValidationMessagePipe, HlmFieldImports, HlmInputImports],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="assistant-usage-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.assistant-usage.AccountUsername') }}
          </label>
          <input
            id="accountUsername"
            [formField]="signalForm.accountUsername"
            hlmInput
          />
          @for (error of signalForm.accountUsername().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.assistant-usage.Period') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="period"
            aria-required="true"
            [formField]="signalForm.period"
            hlmInput
          />
          @for (error of signalForm.period().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.assistant-usage.InputTokens') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="inputTokens"
            aria-required="true"
            type="number"
            [formField]="signalForm.inputTokens"
            step="1"
            hlmInput
          />
          @for (error of signalForm.inputTokens().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.assistant-usage.OutputTokens') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="outputTokens"
            aria-required="true"
            type="number"
            [formField]="signalForm.outputTokens"
            step="1"
            hlmInput
          />
          @for (error of signalForm.outputTokens().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class AssistantUsageFormComponent {
  // inputs
  readonly initial = input<ToolsAssistantUsage | null>(null);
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
  readonly save = output<ToolsAssistantUsage>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    accountId: string | null;
    accountUsername: string;
    period: string;
    inputTokens: number | null;
    outputTokens: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      accountId: init?.accountId ?? null,
      accountUsername: init?.accountUsername ?? '',
      period: init?.period ?? '',
      inputTokens: init?.inputTokens ?? 0,
      outputTokens: init?.outputTokens ?? 0,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.accountUsername, 128);
    required(path.period);
    maxLength(path.period, 7);
    required(path.inputTokens);
    required(path.outputTokens);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ToolsAssistantUsage);
    });
  }
}
