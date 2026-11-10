/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { StatusBadge, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideActivity } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningIssueType,
  type ProductionPlanningProcess,
  type ProductionPlanningProductionOrderPositionEvent,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { PRODUCTION_EVENT_STATUS_COLORS } from '../../shared';
import { PRODUCTION_ORDER_POSITION_EVENT_DETAIL_CONFIG } from '../data-access/production-order-position-event.detail-config';
import { PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG } from '../data-access/production-order-position-event.list-config';
import { ProductionOrderPositionEventFormComponent } from './production-order-position-event-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    StatusBadge,
    ProductionOrderPositionEventFormComponent,
  ],
  providers: [provideIcons({ lucideActivity }), provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideActivity"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{
              t('production-planning.production-order-position-event.ProductionOrderPositionEvent')
            }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex flex-wrap items-center gap-2">
          <!-- #region customizations — event status, at the height of the actions so the header keeps its height -->
          @if (event(); as current) {
            <au-status-badge
              [status]="current.status"
              [colors]="statusColors"
              prefix="production-planning.production-order-position-event.Status"
            />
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
              form="production-order-position-event-form"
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
              {{
                t(
                  'production-planning.production-order-position-event.ProductionOrderPositionEventDetails'
                )
              }}
            </h3>
            <p hlmCardDescription>
              {{
                t(
                  'production-planning.production-order-position-event.ProductionOrderPositionEventDetailsDescription'
                )
              }}
            </p>
          </div>
          <div hlmCardContent>
            <au-production-order-position-event-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [processOptions]="processOptions()"
              [roomOptions]="roomOptions()"
              [equipmentOptions]="equipmentOptions()"
              [issueTypeOptions]="issueTypeOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class ProductionOrderPositionEventDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<ProductionPlanningProductionOrderPositionEvent>({
    listConfig: PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG,
    detailConfig: PRODUCTION_ORDER_POSITION_EVENT_DETAIL_CONFIG,
  });

  // #region customizations — status shown next to the actions; absent while creating
  protected readonly statusColors = PRODUCTION_EVENT_STATUS_COLORS;
  protected readonly event = computed(() => (this.mode() === 'edit' ? this.shell.initial() : null));
  // #endregion customizations

  readonly processOptions = signal<ProductionPlanningProcess[]>([]);
  readonly roomOptions = signal<ProductionPlanningRoom[]>([]);
  readonly equipmentOptions = signal<ProductionPlanningEquipment[]>([]);
  readonly issueTypeOptions = signal<ProductionPlanningIssueType[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    {
      translation: 'navigation.ProductionOrderPositionEvents',
      link: '/production-planning/production-order-position-event',
    },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: ProductionPlanningProductionOrderPositionEvent | null;
          processOptions?: ProductionPlanningProcess[];
          roomOptions?: ProductionPlanningRoom[];
          equipmentOptions?: ProductionPlanningEquipment[];
          issueTypeOptions?: ProductionPlanningIssueType[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.processOptions.set(data?.processOptions ?? []);
    this.roomOptions.set(data?.roomOptions ?? []);
    this.equipmentOptions.set(data?.equipmentOptions ?? []);
    this.issueTypeOptions.set(data?.issueTypeOptions ?? []);
  }

  async onSave(value: ProductionPlanningProductionOrderPositionEvent): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/production-planning/production-order-position-event']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/production-planning/production-order-position-event']);
  }
}
