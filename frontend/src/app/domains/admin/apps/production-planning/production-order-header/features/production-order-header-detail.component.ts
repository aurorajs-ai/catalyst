/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { StatusBadge, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideReceipt } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type ProductionPlanningProduct,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningProductionOrderHeader,
} from '@src/src/app/aurora.types';
import { ProductionOrderPositionListComponent } from '../../production-order-position/features';
import { PRODUCTION_ORDER_STATUS_COLORS } from '../../shared';
import { PRODUCTION_ORDER_HEADER_DETAIL_CONFIG } from '../data-access/production-order-header.detail-config';
import { PRODUCTION_ORDER_HEADER_LIST_CONFIG } from '../data-access/production-order-header.list-config';
import { ProductionOrderHeaderFormComponent } from './production-order-header-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    StatusBadge,
    ProductionOrderHeaderFormComponent,
    ProductionOrderPositionListComponent,
  ],
  providers: [provideIcons({ lucideReceipt }), provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideReceipt"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('production-planning.production-order-header.ProductionOrderHeader') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex flex-wrap items-center gap-2">
          <!-- #region customizations — campaign identity, at the height of the actions so the header keeps its height -->
          @if (campaign(); as current) {
            <div class="flex min-w-0 items-center gap-2">
              @if (current.code) {
                <span class="truncate font-mono text-sm font-medium">{{ current.code }}</span>
              }
              <au-status-badge
                [status]="current.status"
                [colors]="statusColors"
                prefix="production-planning.production-order-header.Status"
              />
            </div>
          }
          <!-- #endregion customizations -->
          <div class="ml-auto flex shrink-0 items-center gap-2">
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
              form="production-order-header-form"
            >
              @if (shell.loading()) {
                <hlm-spinner class="text-sm" />
              }
              {{ mode() === 'new' ? t('Create') : t('Save') }}
            </button>
          </div>
        </div>

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{ t('production-planning.production-order-header.ProductionOrderHeaderDetails') }}
            </h3>
            <p hlmCardDescription>
              {{
                t(
                  'production-planning.production-order-header.ProductionOrderHeaderDetailsDescription'
                )
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-production-order-header-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [productionCenterOptions]="productionCenterOptions()"
              [productOptions]="productOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('production-planning.production-order-position.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <!-- #region customizations — resource-assignment selectors need the campaign's production center (design.md D5) -->
              <au-production-order-position-list
                [parentFilter]="{ field: 'productionOrderHeaderId', value: parentId() ?? '' }"
                mode="embed"
                surface="card"
                [productionCenterId]="campaign()?.productionCenterId ?? null"
              />
              <!-- #endregion customizations -->
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class ProductionOrderHeaderDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<ProductionPlanningProductionOrderHeader>({
    listConfig: PRODUCTION_ORDER_HEADER_LIST_CONFIG,
    detailConfig: PRODUCTION_ORDER_HEADER_DETAIL_CONFIG,
  });

  // #region customizations — identity shown next to the actions; absent while creating
  protected readonly statusColors = PRODUCTION_ORDER_STATUS_COLORS;
  protected readonly campaign = computed(() =>
    this.mode() === 'edit' ? this.shell.initial() : null,
  );
  // #endregion customizations

  readonly productionCenterOptions = signal<ProductionPlanningProductionCenter[]>([]);
  readonly productOptions = signal<ProductionPlanningProduct[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.ProductionOrderHeaders',
      link: '/production-planning/production-order-header',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: ProductionPlanningProductionOrderHeader | null;
          productionCenterOptions?: ProductionPlanningProductionCenter[];
          productOptions?: ProductionPlanningProduct[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.productionCenterOptions.set(data?.productionCenterOptions ?? []);
    this.productOptions.set(data?.productOptions ?? []);
  }

  async onSave(value: ProductionPlanningProductionOrderHeader): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/production-planning/production-order-header']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/production-planning/production-order-header']);
  }
}
