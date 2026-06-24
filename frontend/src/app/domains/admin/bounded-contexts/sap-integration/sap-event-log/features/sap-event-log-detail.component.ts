/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideFileText } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type SapIntegrationSapEventLog } from '@src/src/app/aurora.types';
import { SAP_EVENT_LOG_DETAIL_CONFIG } from '../data-access/sap-event-log.detail-config';
import { SAP_EVENT_LOG_LIST_CONFIG } from '../data-access/sap-event-log.list-config';
import { SapEventLogFormComponent } from './sap-event-log-form.component';

// #region AI customizations
@Component({
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmCardImports, SapEventLogFormComponent],
  providers: [provideIcons({ lucideFileText }), provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideFileText"
              class="text-[1em]"
            />
            {{ t('View') }}
            {{ t('sap-integration.sap-event-log.SapEventLog') }}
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
            <h3 hlmCardTitle>{{ t('sap-integration.sap-event-log.SapEventLogDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('sap-integration.sap-event-log.SapEventLogDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-sap-event-log-form
              #form
              [initial]="shell.initial()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class SapEventLogDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly shell = useAggregateShell<SapIntegrationSapEventLog>({
    listConfig: SAP_EVENT_LOG_LIST_CONFIG,
    detailConfig: SAP_EVENT_LOG_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.SapEventLogs', link: '/sap-integration/sap-event-log' },
    { translation: 'View' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as SapIntegrationSapEventLog | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  onBack(): void {
    this.router.navigate(['/sap-integration/sap-event-log']);
  }
}
// #endregion
