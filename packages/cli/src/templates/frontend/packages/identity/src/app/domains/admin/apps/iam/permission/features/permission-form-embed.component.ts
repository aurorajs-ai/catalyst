/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type IamPermission } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-permission-form-embed',
  imports: [FormField, TranslocoDirective, ValidationMessagePipe, HlmFieldImports, HlmInputImports],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <form
        id="permission-form-embed"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('iam.permission.Name') }}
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
      </form>
    </ng-container>
  `,
})
export class PermissionFormEmbedComponent {
  // inputs
  readonly initial = input<IamPermission | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): same rationale as the
  // standalone form (see __module_name__-form.component.ts.eta) — `mode`
  // stays the ROUTE/presentation mode, `transportMode` is the mode this
  // save actually travels as when the two diverge. Optional and always
  // declared (like `mode`): falls back to `mode()` wherever the caller has
  // nothing different to report.
  readonly transportMode = input<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

  // outputs
  readonly save = output<IamPermission>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      const payload = {
        ...this.model(),
        boundedContextId: this.parentValue(),
      } as unknown as IamPermission;
      this.save.emit(payload);
    });
  }
}
