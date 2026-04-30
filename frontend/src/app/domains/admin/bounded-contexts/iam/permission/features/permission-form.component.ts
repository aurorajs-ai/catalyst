/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AsyncSearchSelectComponent, type Option, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type IamBoundedContext, type IamPermission } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-permission-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    AsyncSearchSelectComponent,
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="name"
          >
            {{ t('iam.permission.Name') }}
          </label>
          <input
            id="name"
            hlmInput
            formControlName="name"
            maxlength="128"
          />
          <hlm-field-error>
            {{ signalForm.get('name')?.errors | validationMessage }}
          </hlm-field-error>
        </hlm-field>
        <au-async-search-select
          class="col-span-12 md:col-span-12"
          [value]="signalForm.controls['boundedContextId'].value"
          [options]="boundedContextAsOptions()"
          [loading]="boundedContextLoading()"
          [placeholder]="t('iam.permission.BoundedContextId')"
          [emptyMessage]="t('NoResults')"
          (valueChange)="
            signalForm.controls['boundedContextId'].setValue($event); signalForm.markAsDirty()
          "
          (searchChange)="boundedContextSearch.emit($event)"
          (loadMore)="boundedContextLoadMore.emit()"
          (touched)="signalForm.controls['boundedContextId'].markAsTouched()"
        />
      </form>
      <!-- #endregion AURORA:FORM-FIELDS-END -->
    </ng-container>
  `,
})
export class PermissionFormComponent {
  // injections
  private readonly fb = inject(FormBuilder);

  // inputs
  readonly initial = input<IamPermission | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<IamPermission>();
  readonly cancel = output<void>();
  readonly boundedContextSearch = output<string>();
  readonly boundedContextLoadMore = output<void>();

  readonly boundedContextOptions = input<IamBoundedContext[]>([]);
  readonly boundedContextLoading = input<boolean>(false);

  protected readonly boundedContextAsOptions = computed<Option[]>(() =>
    this.boundedContextOptions().map((o) => ({ value: o.id, label: o.name })),
  );

  readonly signalForm: FormGroup = this.fb.group({
    id: [null],
    name: ['', [Validators.required, Validators.maxLength(128)]],
    boundedContextId: [
      null,
      [Validators.required, Validators.minLength(36), Validators.maxLength(36)],
    ],
  });

  constructor() {
    effect(() => this.signalForm.reset(this.initial() ?? undefined));
  }

  submit(): void {
    if (this.signalForm.invalid) {
      this.signalForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.signalForm.value as IamPermission);
  }
}
