/**
 * SapEventLog status badge.
 * DEAD_LETTERED → destructive variant (red); PROCESSED → soft green; RECEIVED → default.
 */
import { Component, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { type SapIntegrationSapEventLogStatusEnum } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sap-event-log-status-badge',
  imports: [TranslocoDirective, HlmBadgeImports],
  providers: [provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      @if (status(); as value) {
        @if (value === 'DEAD_LETTERED') {
          <span
            hlmBadge
            variant="destructive"
          >
            {{ t('sap-integration.sap-event-log.Status.DEAD_LETTERED') }}
          </span>
        } @else if (value === 'PROCESSED') {
          <span
            class="border-transparent bg-green-500/10 text-green-600 dark:bg-green-500/20 dark:text-green-400"
            hlmBadge
          >
            {{ t('sap-integration.sap-event-log.Status.PROCESSED') }}
          </span>
        } @else {
          <span hlmBadge>
            {{ t('sap-integration.sap-event-log.Status.RECEIVED') }}
          </span>
        }
      } @else {
        —
      }
    </ng-container>
  `,
})
export class SapEventLogStatusBadge {
  readonly status = input<SapIntegrationSapEventLogStatusEnum | string | null | undefined>(null);
}
