/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLink2 } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type ToolsCustomFieldGroupEntity } from '@src/src/app/aurora.types';
import { CUSTOM_FIELD_GROUP_ENTITY_DETAIL_CONFIG } from '../data-access/custom-field-group-entity.detail-config';
import { CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG } from '../data-access/custom-field-group-entity.list-config';
import { CustomFieldGroupEntityFormComponent } from './custom-field-group-entity-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    CustomFieldGroupEntityFormComponent,
  ],
  providers: [provideIcons({ lucideLink2 }), provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideLink2"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('tools.custom-field-group-entity.CustomFieldGroupEntity') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ t('Cancel') }}
          </button>
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            hlmBtn
            size="sm"
            form="custom-field-group-entity-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{ t('tools.custom-field-group-entity.CustomFieldGroupEntityDetails') }}
            </h3>
            <p hlmCardDescription>
              {{ t('tools.custom-field-group-entity.CustomFieldGroupEntityDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-custom-field-group-entity-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class CustomFieldGroupEntityDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<ToolsCustomFieldGroupEntity>({
    listConfig: CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG,
    detailConfig: CUSTOM_FIELD_GROUP_ENTITY_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.CustomFieldGroupEntities',
      link: '/tools/custom-field-group-entity',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsCustomFieldGroupEntity | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: ToolsCustomFieldGroupEntity): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/tools/custom-field-group-entity']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/tools/custom-field-group-entity']);
  }
}
