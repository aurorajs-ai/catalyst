/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { type IamPermissionRole } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-permission-role-form-embed',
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
export class PermissionRoleFormEmbedComponent {
  private readonly fb = inject(FormBuilder);

  readonly initial = input<IamPermissionRole | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

  readonly save = output<IamPermissionRole>();
  readonly cancel = output<void>();

  readonly signalForm: FormGroup = this.fb.group({
    roleId: [null],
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
    const payload = {
      ...this.signalForm.value,
      permissionId: this.parentValue(),
    } as IamPermissionRole;
    this.save.emit(payload);
  }
}
