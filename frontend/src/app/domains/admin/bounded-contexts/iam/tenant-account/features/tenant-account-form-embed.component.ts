/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { type IamTenantAccount } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-tenant-account-form-embed',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, TranslocoDirective],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      ></form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class TenantAccountFormEmbedComponent {
  private readonly fb = inject(FormBuilder);

  readonly initial = input<IamTenantAccount | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

  readonly save = output<IamTenantAccount>();
  readonly cancel = output<void>();

  readonly signalForm: FormGroup = this.fb.group({
    accountId: [null],
  });

  constructor() {
    effect(() => this.signalForm.reset(this.initial() ?? undefined));
  }

  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }
    // FK injected here because the control is not in the FormGroup.
    const payload = { ...this.signalForm.value, tenantId: this.parentValue() } as IamTenantAccount;
    this.save.emit(payload);
  }
}
