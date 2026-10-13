/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideWrench } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type ProductionPlanningEquipment,
  type ProductionPlanningProcess,
  type ProductionPlanningProductionCenter,
  type ProductionPlanningRoom,
} from '@src/src/app/aurora.types';
import { EquipmentFormatListComponent } from '../../equipment-format/features';
import { EQUIPMENT_DETAIL_CONFIG } from '../data-access/equipment.detail-config';
import { EQUIPMENT_LIST_CONFIG } from '../data-access/equipment.list-config';
import { EquipmentFormComponent } from './equipment-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    EquipmentFormComponent,
    EquipmentFormatListComponent,
  ],
  providers: [provideIcons({ lucideWrench }), provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideWrench"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('production-planning.equipment.Equipment') }}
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
            form="equipment-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('production-planning.equipment.EquipmentDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('production-planning.equipment.EquipmentDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-equipment-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [processOptions]="processOptions()"
              [productionCenterOptions]="productionCenterOptions()"
              [roomOptions]="roomOptions()"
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
              <h3 hlmCardTitle>{{ t('production-planning.equipment-format.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <au-equipment-format-list
                [parentFilter]="{ field: 'equipmentId', value: parentId() ?? '' }"
                mode="embed"
                surface="card"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class EquipmentDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<ProductionPlanningEquipment>({
    listConfig: EQUIPMENT_LIST_CONFIG,
    detailConfig: EQUIPMENT_DETAIL_CONFIG,
  });

  readonly processOptions = signal<ProductionPlanningProcess[]>([]);
  readonly productionCenterOptions = signal<ProductionPlanningProductionCenter[]>([]);
  readonly roomOptions = signal<ProductionPlanningRoom[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Equipments', link: '/production-planning/equipment' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: ProductionPlanningEquipment | null;
          processOptions?: ProductionPlanningProcess[];
          productionCenterOptions?: ProductionPlanningProductionCenter[];
          roomOptions?: ProductionPlanningRoom[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.processOptions.set(data?.processOptions ?? []);
    this.productionCenterOptions.set(data?.productionCenterOptions ?? []);
    this.roomOptions.set(data?.roomOptions ?? []);
  }

  async onSave(value: ProductionPlanningEquipment): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/production-planning/equipment']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/production-planning/equipment']);
  }
}
