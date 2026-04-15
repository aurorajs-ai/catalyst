/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { pickModel, useBreadcrumbs, useGraphqlDetail, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideShield } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type IamPermission } from '@src/src/app/aurora.types';
import { lastValueFrom } from 'rxjs';
import { PERMISSION_DETAIL_CONFIG } from '../data-access/permission.detail-config';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    ValidationMessagePipe,
    RouterLink,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSpinnerImports,
  ],
  providers: [provideIcons({ lucideShield }), provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideShield"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('iam.permission.Permission') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <a
            hlmBtn
            variant="outline"
            size="sm"
            routerLink="/iam/permission"
          >
            {{ t('Cancel') }}
          </a>
          <button
            [disabled]="signalForm.invalid || signalForm.pristine || detail.loading()"
            hlmBtn
            size="sm"
            (click)="onSubmit()"
          >
            @if (detail.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form -->
        <section
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('iam.permission.PermissionDetails') }}</h3>
            <p hlmCardDescription>{{ t('iam.permission.PermissionDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <form
              class="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2"
              [formGroup]="signalForm"
              (ngSubmit)="onSubmit()"
            >
              <hlm-field class="col-span-2">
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
            </form>
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class PermissionDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly detail = useGraphqlDetail<IamPermission>(PERMISSION_DETAIL_CONFIG);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Permissions', link: '/iam/permission' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  // forms
  readonly signalModel = pickModel(this.route.snapshot.data['item'], {
    id: '',
    name: '',
    boundedContextId: '',
  });

  readonly signalForm = this.fb.group({
    id: [
      this.signalModel.id,
      [Validators.required, Validators.minLength(36), Validators.maxLength(36)],
    ],
    name: [this.signalModel.name, [Validators.required, Validators.maxLength(128)]],
    boundedContextId: [
      this.signalModel.boundedContextId,
      [Validators.required, Validators.minLength(36), Validators.maxLength(36)],
    ],
  });

  async onSubmit() {
    if (this.signalForm.invalid) return;

    try {
      if (this.mode() === 'new') {
        await lastValueFrom(this.detail.create(this.signalForm.value as Record<string, unknown>));
        toast.success(
          `${this.transloco.translate('Created.M')} ${this.transloco.translate('Successfully')}`,
        );
      } else {
        await lastValueFrom(this.detail.update(this.signalForm.value as Record<string, unknown>));
        toast.success(
          `${this.transloco.translate('Saved.M')} ${this.transloco.translate('Successfully')}`,
        );
      }

      this.router.navigate(['/iam/permission']);
    } catch {
      toast.error(this.transloco.translate('SomethingWentWrong'));
    }
  }
}
