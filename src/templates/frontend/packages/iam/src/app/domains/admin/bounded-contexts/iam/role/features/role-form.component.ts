/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type IamRole } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-role-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
  ],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <form
        id="role-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('iam.role.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('iam.role.Code') }}
          </label>
          <input
            id="code"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="defaultRedirection"
          >
            {{ t('iam.role.DefaultRedirection') }}
          </label>
          <input
            id="defaultRedirection"
            [formField]="signalForm.defaultRedirection"
            hlmInput
          />
          @for (error of signalForm.defaultRedirection().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="hasHiddenVerticalNavigation"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.hasHiddenVerticalNavigation"
              inputId="hasHiddenVerticalNavigation"
            />
            {{ t('iam.role.HasHiddenVerticalNavigation') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isMaster"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isMaster"
              inputId="isMaster"
            />
            {{ t('iam.role.IsMaster') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class RoleFormComponent {
  // inputs
  readonly initial = input<IamRole | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamRole>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    name: string;
    code: string;
    defaultRedirection: string;
    hasHiddenVerticalNavigation: boolean;
    isMaster: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      name: init?.name ?? '',
      code: init?.code ?? '',
      defaultRedirection: init?.defaultRedirection ?? '',
      hasHiddenVerticalNavigation: init?.hasHiddenVerticalNavigation ?? false,
      isMaster: init?.isMaster ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    maxLength(path.code, 64);
    maxLength(path.defaultRedirection, 2046);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as IamRole);
    });
  }
}
