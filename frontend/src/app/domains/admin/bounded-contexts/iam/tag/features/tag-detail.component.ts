/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { pickModel, useBreadcrumbs, useGraphqlDetail, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTag } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type IamTag } from '@src/src/app/aurora.types';
import { lastValueFrom } from 'rxjs';
import { TAG_DETAIL_CONFIG } from '../data-access/tag.detail-config';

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
  providers: [provideIcons({ lucideTag }), provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideTag"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('iam.tag.Tag') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <a
            hlmBtn
            variant="outline"
            size="sm"
            routerLink="/iam/tag"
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
            <h3 hlmCardTitle>{{ t('iam.tag.TagDetails') }}</h3>
            <p hlmCardDescription>{{ t('iam.tag.TagDetailsDescription') }}</p>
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
                  for="rowId"
                >
                  {{ t('iam.tag.RowId') }}
                </label>
                <input
                  id="rowId"
                  type="number"
                  step="1"
                  hlmInput
                  formControlName="rowId"
                />
                <hlm-field-error>
                  {{ signalForm.get('rowId')?.errors | validationMessage }}
                </hlm-field-error>
              </hlm-field>
              <hlm-field class="col-span-1">
                <label
                  hlmLabel
                  for="name"
                >
                  {{ t('iam.tag.Name') }}
                </label>
                <input
                  id="name"
                  hlmInput
                  formControlName="name"
                  maxlength="64"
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
export default class TagDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly detail = useGraphqlDetail<IamTag>(TAG_DETAIL_CONFIG);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Tags', link: '/iam/tag' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  // forms
  readonly signalModel = pickModel(this.route.snapshot.data['item'], {
    id: '',
    name: '',
  });

  readonly signalForm = this.fb.group({
    id: [
      this.signalModel.id,
      [Validators.required, Validators.minLength(36), Validators.maxLength(36)],
    ],
    name: [this.signalModel.name, [Validators.required, Validators.maxLength(64)]],
  });

  async onSubmit() {
    if (this.signalForm.invalid) return;

    try {
      if (this.mode() === 'new') {
        await lastValueFrom(this.detail.create(this.signalForm.value as Record<string, unknown>));
        toast.success(
          `${this.transloco.translate('Created.F')} ${this.transloco.translate('Successfully')}`,
        );
      } else {
        await lastValueFrom(this.detail.update(this.signalForm.value as Record<string, unknown>));
        toast.success(
          `${this.transloco.translate('Saved.F')} ${this.transloco.translate('Successfully')}`,
        );
      }

      this.router.navigate(['/iam/tag']);
    } catch {
      toast.error(this.transloco.translate('SomethingWentWrong'));
    }
  }
}
