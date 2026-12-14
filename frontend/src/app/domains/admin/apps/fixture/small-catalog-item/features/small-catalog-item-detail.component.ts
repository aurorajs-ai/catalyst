/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideList } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type FixtureSmallCatalogItem } from '@src/src/app/aurora.types';
import { SMALL_CATALOG_ITEM_DETAIL_CONFIG } from '../data-access/small-catalog-item.detail-config';
import { SMALL_CATALOG_ITEM_LIST_CONFIG } from '../data-access/small-catalog-item.list-config';
import { SmallCatalogItemFormComponent } from './small-catalog-item-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    SmallCatalogItemFormComponent,
  ],
  providers: [provideIcons({ lucideList }), provideTranslocoScope('fixture')],
  template: `
    <ng-container *transloco="let t; scope: 'fixture'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="fixture.small-catalog-item.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideList"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('fixture.small-catalog-item.SmallCatalogItem') }}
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
            data-tour="fixture.small-catalog-item.save"
            hlmBtn
            size="sm"
            form="small-catalog-item-form"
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
            <h3 hlmCardTitle>{{ t('fixture.small-catalog-item.SmallCatalogItemDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('fixture.small-catalog-item.SmallCatalogItemDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-small-catalog-item-form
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
export default class SmallCatalogItemDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<FixtureSmallCatalogItem>({
    listConfig: SMALL_CATALOG_ITEM_LIST_CONFIG,
    detailConfig: SMALL_CATALOG_ITEM_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.SmallCatalogItems', link: '/fixture/small-catalog-item' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as FixtureSmallCatalogItem | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: FixtureSmallCatalogItem): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/fixture/small-catalog-item']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/fixture/small-catalog-item']);
  }
}
