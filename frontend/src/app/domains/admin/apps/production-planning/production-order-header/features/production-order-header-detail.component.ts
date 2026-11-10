/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CurrentAccountService, StatusBadge, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArchive, lucideReceipt } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type ProductionPlanningProduct,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningProductionOrderHeader,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { ProductionOrderPositionListComponent } from '../../production-order-position/features';
import { PRODUCTION_ORDER_STATUS_COLORS } from '../../shared';
import { canProvisionProductionOrderHeader } from '../data-access/production-order-header.derive';
import { PRODUCTION_ORDER_HEADER_DETAIL_CONFIG } from '../data-access/production-order-header.detail-config';
import { mutateProvisionProductionOrderHeaderById } from '../data-access/production-order-header.graphql';
import { PRODUCTION_ORDER_HEADER_LIST_CONFIG } from '../data-access/production-order-header.list-config';
import { ProductionOrderHeaderFormComponent } from './production-order-header-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    StatusBadge,
    ProductionOrderHeaderFormComponent,
    ProductionOrderPositionListComponent,
  ],
  providers: [
    provideIcons({ lucideArchive, lucideReceipt }),
    provideTranslocoScope('production-planning'),
  ],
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
            <!-- #region customizations — provision action, PENDING campaigns + update permission (BR-PROD-HEADER-008) -->
            @if (canProvision()) {
              <button
                [disabled]="shell.loading() || provisioning() || form.signalForm().dirty()"
                hlmBtn
                variant="outline"
                size="sm"
                (click)="onProvision()"
              >
                <ng-icon
                  name="lucideArchive"
                  class="mr-2"
                />
                {{ t('production-planning.production-order-header.Provision') }}
              </button>
            }
            <!-- #endregion customizations -->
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
              <!-- #region customizations — resource-assignment selectors need the campaign's
              production center (design.md D5); the four position actions (create, edit, delete,
              close) are blocked while the header form differs from its loaded value
              (form.hasChanges()) — any successful mutation triggers onPositionsChanged ->
              shell.fetchForEdit, which resets the form's linkedSignal model and would discard
              unsaved edits -->
              <au-production-order-position-list
                [parentFilter]="{ field: 'productionOrderHeaderId', value: parentId() ?? '' }"
                [productionCenterId]="campaign()?.productionCenterId ?? null"
                [positionActionsDisabled]="form.hasChanges()"
                mode="embed"
                surface="card"
                (positionsChanged)="onPositionsChanged()"
              />
              <!-- #endregion customizations -->
            </div>
          </section>
        }

        <!-- #region customizations — provision confirmation dialog (BR-PROD-HEADER-008) -->
        <hlm-alert-dialog>
          <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
            <hlm-alert-dialog-header>
              <h2 hlmAlertDialogTitle>
                {{ t('production-planning.production-order-header.Provision') }}
                {{ t('production-planning.production-order-header.ProductionOrderHeader') }}
              </h2>
              <p hlmAlertDialogDescription>
                {{
                  t('production-planning.production-order-header.ProvisionConfirmation', {
                    name: campaign()?.code,
                  })
                }}
              </p>
            </hlm-alert-dialog-header>
            <hlm-alert-dialog-footer>
              <button
                hlmAlertDialogCancel
                (click)="ctx.close()"
              >
                {{ t('Cancel') }}
              </button>
              <button
                hlmAlertDialogAction
                (click)="onConfirmProvision(); ctx.close()"
              >
                {{ t('production-planning.production-order-header.Provision') }}
              </button>
            </hlm-alert-dialog-footer>
          </hlm-alert-dialog-content>
        </hlm-alert-dialog>
        <!-- #endregion customizations -->
      </div>
    </ng-container>
  `,
})
export default class ProductionOrderHeaderDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly apollo = inject(Apollo);
  private readonly currentAccount = inject(CurrentAccountService);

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
  protected readonly canProvision = computed(() =>
    canProvisionProductionOrderHeader(
      this.mode(),
      this.campaign()?.status,
      this.currentAccount.hasPermission('productionPlanning.productionOrderHeader.update'),
    ),
  );
  protected readonly provisioning = signal(false);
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

  // #region customizations — position mutation cascade: every successful position mutation
  // re-fetches the header, because several header fields
  // (`totalWeight`, `totalProcessedWeight`, `totalDuration`) are accumulated from position-level
  // data (cliter/production-planning/production-order-header.aurora.yaml), and a close may
  // additionally cascade the header status to DONE — re-fetch it the same way
  // `onConfirmProvision` does below
  async onPositionsChanged(): Promise<void> {
    const id = this.parentId();
    if (!id) return;
    await this.shell.fetchForEdit(id);
  }
  // #endregion customizations

  // #region customizations — provision action (BR-PROD-HEADER-008); re-fetches instead of
  // navigating away since the operator stays on the campaign to see its new status
  private readonly provisionDialog = viewChild(HlmAlertDialog);

  onProvision(): void {
    this.provisionDialog()?.open();
  }

  async onConfirmProvision(): Promise<void> {
    const id = this.parentId();
    if (!id || this.provisioning()) return;

    this.provisioning.set(true);
    try {
      await mutateProvisionProductionOrderHeaderById(this.apollo, id);
      toast.success(
        this.transloco.translate(
          'production-planning.production-order-header.ProductionOrderHeaderProvisioned',
        ),
      );
      await this.shell.fetchForEdit(id);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.provisioning.set(false);
    }
  }
  // #endregion customizations
}
