/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 *
 * static-graphql-documents follow-up: aligned with the sibling read-only detail
 * shells (sap-event-log, sap-sync-error) — SapSyncState's form component is
 * "MANUALLY MAINTAINED — vista de solo lectura" (see sap-sync-state-form.component.ts):
 * a system-maintained sync watermark with no form()/validators/submit. This shell had
 * drifted to the standard editable-form template (mode/signalForm/Save), which does not
 * match the form's read-only contract (no `mode` input, no `save` output, no
 * `signalForm`) — a latent mismatch only surfaced once `ng build` ran clean end-to-end.
 * Reverted to the read-only pattern, matching sap-event-log-detail.component.ts.
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';
import { SAP_SYNC_STATE_DETAIL_CONFIG } from '../data-access/sap-sync-state.detail-config';
import { SAP_SYNC_STATE_LIST_CONFIG } from '../data-access/sap-sync-state.list-config';
import { SapSyncStateFormComponent } from './sap-sync-state-form.component';

// #region AI customizations
@Component({
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmCardImports, SapSyncStateFormComponent],
  providers: [provideIcons({ lucideRefreshCw }), provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideRefreshCw"
              class="text-[1em]"
            />
            {{ t('View') }}
            {{ t('sap-integration.sap-sync-state.SapSyncState') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onBack()"
          >
            {{ t('Back') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('sap-integration.sap-sync-state.SapSyncStateDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('sap-integration.sap-sync-state.SapSyncStateDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-sap-sync-state-form [initial]="shell.initial()" />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class SapSyncStateDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly shell = useAggregateShell<SapIntegrationSapSyncState>({
    listConfig: SAP_SYNC_STATE_LIST_CONFIG,
    detailConfig: SAP_SYNC_STATE_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.SapSyncStates', link: '/sap-integration/sap-sync-state' },
    { translation: 'View' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as SapIntegrationSapSyncState | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  onBack(): void {
    this.router.navigate(['/sap-integration/sap-sync-state']);
  }
}
// #endregion
