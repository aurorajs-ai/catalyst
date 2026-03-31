/**
 * @aurora-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { useGraphqlDetail } from '@aurora';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFormFieldImports } from '@spartan-ng/helm/form-field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import type { IamTag } from '@src/src/app/aurora.types';
import { lastValueFrom } from 'rxjs';
import { TAG_DETAIL_CONFIG } from '../data-access/tag.detail-config';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmButtonImports,
    HlmCardImports,
    HlmFormFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSpinnerImports,
  ],
  template: `
    <div class="space-y-6 p-6">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold tracking-tight">
          {{ mode() === 'new' ? 'Create Tag' : 'Edit Tag' }}
        </h1>
        <div class="flex gap-2">
          <a
            hlmBtn
            variant="outline"
            routerLink="/iam/tag"
          >
            Cancel
          </a>
          <button
            [disabled]="fg.invalid || fg.pristine || detail.loading()"
            hlmBtn
            (click)="onSubmit()"
          >
            @if (detail.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? 'Create' : 'Save' }}
          </button>
        </div>
      </div>

      <!-- Form -->
      <section
        class="max-w-lg"
        hlmCard
      >
        <div hlmCardHeader>
          <h3 hlmCardTitle>Tag details</h3>
          <p hlmCardDescription>Fill in the tag information.</p>
        </div>
        <div hlmCardContent>
          <form
            class="space-y-4"
            [formGroup]="fg"
            (ngSubmit)="onSubmit()"
          >
            <hlm-form-field>
              <label
                hlmLabel
                for="name"
              >
                Name
              </label>
              <input
                id="name"
                hlmInput
                formControlName="name"
                placeholder="Tag name"
                maxlength="64"
              />
              <hlm-error>Name is required.</hlm-error>
            </hlm-form-field>
          </form>
        </div>
      </section>
    </div>
  `,
})
export default class TagDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly item = signal<IamTag | null>(this.route.snapshot.data['item'] ?? null);
  readonly detail = useGraphqlDetail<IamTag>(TAG_DETAIL_CONFIG);

  readonly fg = this.fb.group({
    id: [''],
    name: ['', [Validators.required, Validators.maxLength(64)]],
  });

  constructor() {
    effect(() => {
      const tag = this.item();
      if (tag) this.fg.patchValue(tag);
    });
  }

  async onSubmit() {
    if (this.fg.invalid) return;

    if (this.mode() === 'new') {
      await lastValueFrom(this.detail.create(this.fg.value as Record<string, unknown>));
    } else {
      await lastValueFrom(this.detail.update(this.fg.value as Record<string, unknown>));
    }

    this.router.navigate(['/iam/tag']);
  }
}
