/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { AsyncSearchSelect, ToOptionsPipe, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type IamRole, type ToolsAssistantUsagePolicy } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-assistant-usage-policy-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    AsyncSearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="assistant-usage-policy-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('tools.assistant-usage-policy.RoleId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-async-search-select
            aria-required="true"
            [inputId]="'roleId'"
            [formField]="signalForm.roleId"
            [options]="roleOptions() | toOptions: '{name}'"
            [loading]="roleLoading()"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
            (searchChange)="roleSearch.emit($event)"
            (loadMore)="roleLoadMore.emit()"
          />
          @for (error of signalForm.roleId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('tools.assistant-usage-policy.MonthlyTokenLimit') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="monthlyTokenLimit"
            aria-required="true"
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
export class AssistantUsagePolicyFormComponent {
  // inputs
  readonly initial = input<ToolsAssistantUsagePolicy | null>(null);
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
  readonly save = output<ToolsAssistantUsagePolicy>();
  readonly cancel = output<void>();
  readonly roleSearch = output<string>();
  readonly roleLoadMore = output<void>();
  readonly roleOptions = input<IamRole[]>([]);
  readonly roleLoading = input<boolean>(false);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    roleId: string | null;
    monthlyTokenLimit: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      roleId: init?.roleId ?? null,
      monthlyTokenLimit: init?.monthlyTokenLimit ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.roleId);
    required(path.monthlyTokenLimit);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ToolsAssistantUsagePolicy);
    });
  }
}
