/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 *
 * MANUALLY MAINTAINED — vista de solo lectura.
 * SapEventLog es log inmutable (notification-only desde SAP). Sin form(), validadores ni submit.
 */
import { Component, computed, input, signal } from '@angular/core';
import { StatusBadge } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type SapIntegrationSapEventLog } from '@src/src/app/aurora.types';
import { SAP_EVENT_LOG_STATUS_COLORS } from '../sap-event-log.status-colors';

@Component({
  selector: 'au-sap-event-log-form',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, StatusBadge],
  providers: [provideTranslocoScope('sap-integration'), provideIcons({ lucideCopy, lucideCheck })],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <div class="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
        <!-- EventId -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-event-log.EventId') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.eventId ?? '—' }}</span>
        </div>

        <!-- Type -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-event-log.Type') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.type ?? '—' }}</span>
        </div>

        <!-- Time -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-event-log.Time') }}
          </span>
          <span class="text-sm font-medium">{{ formattedTime() }}</span>
        </div>

        <!-- Source -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-event-log.Source') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.source ?? '—' }}</span>
        </div>

        <!-- Status -->
        <div class="flex flex-col items-start gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-event-log.StatusLabel') }}
          </span>
          <au-status-badge
            [status]="initial()?.status"
            [colors]="statusColors"
            prefix="sap-integration.sap-event-log.Status"
          />
        </div>

        <!-- Attempts -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-event-log.Attempts') }}
          </span>
          <span class="text-sm font-medium">{{ initial()?.attempts ?? '—' }}</span>
        </div>

        <!-- LastAttemptAt -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-event-log.LastAttemptAt') }}
          </span>
          <span class="text-sm font-medium">{{ formattedLastAttemptAt() }}</span>
        </div>

        <!-- ConnectionId -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-event-log.ConnectionId') }}
          </span>
          <span class="text-sm font-medium">{{ initial()?.connectionId ?? '—' }}</span>
        </div>

        <!-- Payload — full width, JSON viewer -->
        <div class="col-span-1 flex flex-col gap-1 md:col-span-2">
          <div class="flex items-center justify-between">
            <span class="text-muted-foreground text-xs">
              {{ t('sap-integration.sap-event-log.Payload') }}
            </span>
            @if (formattedPayload() !== '—') {
              <button
                type="button"
                class="h-7 gap-1.5 text-xs"
                hlmBtn
                variant="ghost"
                size="sm"
                (click)="copyPayload()"
              >
                <ng-icon
                  class="text-[1em]"
                  [name]="copied() ? 'lucideCheck' : 'lucideCopy'"
                />
                {{
                  copied()
                    ? t('sap-integration.sap-event-log.PayloadCopied')
                    : t('sap-integration.sap-event-log.CopyPayload')
                }}
              </button>
            }
          </div>
          <div class="bg-muted max-h-80 overflow-auto rounded-md border p-3">
            <pre class="text-xs break-all whitespace-pre-wrap">{{ formattedPayload() }}</pre>
          </div>
        </div>
      </div>
    </ng-container>
  `,
})
export class SapEventLogFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapEventLog | null>(null);

  protected readonly statusColors = SAP_EVENT_LOG_STATUS_COLORS;

  // computed

  protected readonly formattedTime = computed(() => {
    const raw = this.initial()?.time;
    if (!raw) return '—';
    const d = new Date(raw);
    return isNaN(d.getTime()) ? raw : d.toLocaleString();
  });

  protected readonly formattedLastAttemptAt = computed(() => {
    const raw = this.initial()?.lastAttemptAt;
    if (!raw) return '—';
    const d = new Date(raw);
    return isNaN(d.getTime()) ? raw : d.toLocaleString();
  });

  protected readonly formattedPayload = computed(() => {
    const raw = this.initial()?.payload;
    if (raw === null || raw === undefined || (typeof raw === 'string' && raw.trim() === ''))
      return '—';
    if (typeof raw === 'string') {
      try {
        return JSON.stringify(JSON.parse(raw), null, 2);
      } catch {
        return raw;
      }
    }
    try {
      return JSON.stringify(raw, null, 2);
    } catch {
      return String(raw);
    }
  });

  // clipboard
  protected readonly copied = signal(false);

  async copyPayload(): Promise<void> {
    const value = this.formattedPayload();
    if (value === '—' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(value);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      // clipboard write rejected (permissions/unavailable) — silent, matches project error-handling
    }
  }
}
