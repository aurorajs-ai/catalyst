/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type IamAccount, type IamTenant } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-account-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      >
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="type"
          >
            {{ t('iam.account.Type') }}
          </label>
          <hlm-select formControlName="type">
            <hlm-select-trigger buttonId="type">
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('iam.account.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="USER">
                {{ t('iam.account.Type.USER') }}
              </hlm-select-item>
              <hlm-select-item value="SERVICE">
                {{ t('iam.account.Type.SERVICE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          <hlm-field-error>
            {{ signalForm.get('type')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="code"
          >
            {{ t('iam.account.Code') }}
          </label>
          <input
            id="code"
            hlmInput
            formControlName="code"
            maxlength="64"
          />
          <hlm-field-error>
            {{ signalForm.get('code')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="email"
          >
            {{ t('iam.account.Email') }}
          </label>
          <input
            id="email"
            hlmInput
            formControlName="email"
            maxlength="128"
          />
          <hlm-field-error>
            {{ signalForm.get('email')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="username"
          >
            {{ t('iam.account.Username') }}
          </label>
          <input
            id="username"
            hlmInput
            formControlName="username"
            maxlength="128"
          />
          <hlm-field-error>
            {{ signalForm.get('username')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <hlm-field class="col-span-12 pt-5 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isActive"
          >
            <hlm-switch
              id="isActive"
              class="mr-2"
              formControlName="isActive"
            />
            {{ t('iam.account.IsActive') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="tenantIds"
          >
            {{ t('iam.account.TenantIds') }}
          </label>
          <hlm-select-multiple
            [itemToString]="tenantItemToString"
            formControlName="tenantIds"
          >
            <hlm-select-trigger buttonId="tenantIds">
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValues
                let-values
              >
                <hlm-select-values-content>
                  {{ tenantItemToString(values[0]) }}
                  @if (values.length > 1) {
                    (+{{ values.length - 1 }})
                  }
                </hlm-select-values-content>
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of tenantOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select-multiple>
          <hlm-field-error>
            {{ signalForm.get('tenantIds')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class AccountFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs
  readonly initial = input<IamAccount | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamAccount>();
  readonly cancel = output<void>();
  readonly tenantOptions = input<IamTenant[]>([]);

  protected readonly tenantItemToString = (id: string | null): string =>
    id ? (this.tenantOptions().find((o) => o.id === id)?.name ?? '') : '';

  readonly signalForm: FormGroup = this.fb.group({
    id: [null],
    type: [null, [Validators.required]],
    code: ['', [Validators.maxLength(64)]],
    email: ['', [Validators.maxLength(128)]],
    username: ['', [Validators.required, Validators.maxLength(128)]],
    isActive: [false],
    clientId: [null],
    tags: [[]],
    scopes: [[]],
    dApplicationCodes: [[], [Validators.required]],
    dPermissions: [null, [Validators.required]],
    dTenants: [[], [Validators.required]],
    user: [null],
  });

  constructor() {
    effect(() => {
      const init = this.initial();
      if (init) this.signalForm.reset(init);
    });
  }

  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.signalForm.value as IamAccount);
  }
}
