/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type AutomationRulesEngineDecision } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-rules-engine-decision-form',
  imports: [FormField, TranslocoDirective, ValidationMessagePipe, HlmFieldImports, HlmInputImports],
  providers: [provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <form
        id="rules-engine-decision-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('automation.rules-engine-decision.ContentHash') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="contentHash"
            aria-required="true"
            [formField]="signalForm.contentHash"
            hlmInput
          />
          @for (error of signalForm.contentHash().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class RulesEngineDecisionFormComponent {
  // inputs
  readonly initial = input<AutomationRulesEngineDecision | null>(null);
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
  readonly save = output<AutomationRulesEngineDecision>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    entityId: string | null;
    itemId: string | null;
    accountId: string | null;
    contentHash: string;
    stoppedAtRuleId: string | null;
    facts: string | null;
    rules: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      entityId: init?.entityId ?? null,
      itemId: init?.itemId ?? null,
      accountId: init?.accountId ?? null,
      contentHash: init?.contentHash ?? '',
      stoppedAtRuleId: init?.stoppedAtRuleId ?? null,
      facts: init?.facts ?? null,
      rules: init?.rules ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.contentHash);
    maxLength(path.contentHash, 64);
    required(path.facts);
    required(path.rules);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as AutomationRulesEngineDecision);
    });
  }
}
