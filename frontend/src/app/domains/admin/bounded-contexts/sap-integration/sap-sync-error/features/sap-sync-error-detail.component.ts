/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAlertCircle } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type SapIntegrationSapSyncError } from '@src/src/app/aurora.types';
import { SAP_SYNC_ERROR_DETAIL_CONFIG } from '../data-access/sap-sync-error.detail-config';
import { SAP_SYNC_ERROR_LIST_CONFIG } from '../data-access/sap-sync-error.list-config';
import { SapSyncErrorFormComponent } from './sap-sync-error-form.component';

// #region AI customizations
@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    SapSyncErrorFormComponent,
  ],
  providers: [provideIcons({ lucideAlertCircle }), provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideAlertCircle"
              class="text-[1em]"
            />
            {{ t('View') }}
            {{ t('sap-integration.sap-sync-error.SapSyncError') }}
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
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('sap-integration.sap-sync-error.SapSyncErrorDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('sap-integration.sap-sync-error.SapSyncErrorDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-sap-sync-error-form
              #form
              [initial]="shell.initial()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class SapSyncErrorDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly shell = useAggregateShell<SapIntegrationSapSyncError>({
    listConfig: SAP_SYNC_ERROR_LIST_CONFIG,
    detailConfig: SAP_SYNC_ERROR_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.SapSyncErrors', link: '/sap-integration/sap-sync-error' },
    { translation: 'View' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as SapIntegrationSapSyncError | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  onBack(): void {
    this.router.navigate(['/sap-integration/sap-sync-error']);
  }
}
// #endregion
