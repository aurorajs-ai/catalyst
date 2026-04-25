/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { pickModel } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { type IamPermissionRole } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-permission-role-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, TranslocoDirective],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <!-- #region AURORA:FORM-FIELDS-START -->
      <form
        class="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2"
        [formGroup]="signalForm"
        (ngSubmit)="submit()"
      ></form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class PermissionRoleFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs — explicit, not derived. `mode` is required so shells that forget
  // it become a compile error (prevents clone-from-existing footguns).
  readonly initial = input<IamPermissionRole | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamPermissionRole>();
  readonly cancel = output<void>();

  // forms — hydrated from `initial()` when present, falls back to property defaults
  readonly signalModel = pickModel(this.initial() ?? {}, {
    permissionId: '',
    roleId: '',
  });

  readonly signalForm = this.fb.group({
    permissionId: [this.signalModel.permissionId],
    roleId: [this.signalModel.roleId],
  });

  /**
   * Public submit — shells call this from their own Save button.
   * Validates the form, emits `save` when valid, otherwise marks controls touched
   * so field-level validation messages appear.
   */
  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.signalForm.value as IamPermissionRole);
  }
}
