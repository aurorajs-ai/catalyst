/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 *
 * MANUALLY MAINTAINED — vista de solo lectura.
 * SapSyncState es una marca de agua de sincronización mantenida por el sistema. Sin form(), validadores ni submit.
 */
import { Component, computed, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sap-sync-state-form',
  imports: [TranslocoDirective],
  providers: [provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <div class="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
        <!-- ConnectionId -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-state.ConnectionId') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.connectionId ?? '—' }}</span>
        </div>

        <!-- EntityType -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-state.EntityType') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.entityType ?? '—' }}</span>
        </div>

        <!-- LastSyncAt -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-state.LastSyncAt') }}
          </span>
          <span class="text-sm font-medium">{{ formattedLastSyncAt() }}</span>
        </div>

        <!-- ProcessedCount -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-state.ProcessedCount') }}
          </span>
          <span class="text-sm font-medium">{{ initial()?.processedCount ?? '—' }}</span>
        </div>

        <!-- FailedCount -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-state.FailedCount') }}
          </span>
          <span class="text-sm font-medium">{{ initial()?.failedCount ?? '—' }}</span>
        </div>
      </div>
    </ng-container>
  `,
})
export class SapSyncStateFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapSyncState | null>(null);

  // computed
  protected readonly formattedLastSyncAt = computed(() => {
    const raw = this.initial()?.lastSyncAt;
    if (!raw) return '—';
    const d = new Date(raw);
    return isNaN(d.getTime()) ? raw : d.toLocaleString();
  });
}
