/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 *
 * MANUALLY MAINTAINED — vista de solo lectura.
 * SapSyncError es un registro de auditoría inmutable. Sin form(), validadores ni submit.
 */
import { Component, computed, input, signal } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type SapIntegrationSapSyncError } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sap-sync-error-form',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports],
  providers: [provideTranslocoScope('sap-integration'), provideIcons({ lucideCopy, lucideCheck })],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <div class="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
        <!-- Source -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-error.Source') }}
          </span>
          <span class="text-sm font-medium">
            {{
              initial()?.source
                ? t('sap-integration.sap-sync-error.SourceValues.' + initial()?.source)
                : '—'
            }}
          </span>
        </div>

        <!-- Stage -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-error.Stage') }}
          </span>
          <span class="text-sm font-medium">
            {{
              initial()?.stage
                ? t('sap-integration.sap-sync-error.StageValues.' + initial()?.stage)
                : '—'
            }}
          </span>
        </div>

        <!-- EntityType -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-error.EntityType') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.entityType ?? '—' }}</span>
        </div>

        <!-- EntityKey -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-error.EntityKey') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.entityKey ?? '—' }}</span>
        </div>

        <!-- ErrorMessage — full width, break-words -->
        <div class="col-span-1 flex flex-col gap-1 md:col-span-2">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-error.ErrorMessage') }}
          </span>
          <span class="text-sm font-medium break-words">{{ initial()?.errorMessage ?? '—' }}</span>
        </div>

        <!-- EventId -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-error.EventId') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.eventId ?? '—' }}</span>
        </div>

        <!-- ConnectionId -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-error.ConnectionId') }}
          </span>
          <span class="text-sm font-medium break-all">{{ initial()?.connectionId ?? '—' }}</span>
        </div>

        <!-- OccurredAt -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('sap-integration.sap-sync-error.OccurredAt') }}
          </span>
          <span class="text-sm font-medium">{{ formattedOccurredAt() }}</span>
        </div>

        <!-- Payload — full width, JSON viewer -->
        <div class="col-span-1 flex flex-col gap-1 md:col-span-2">
          <div class="flex items-center justify-between">
            <span class="text-muted-foreground text-xs">
              {{ t('sap-integration.sap-sync-error.Payload') }}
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
                    ? t('sap-integration.sap-sync-error.PayloadCopied')
                    : t('sap-integration.sap-sync-error.CopyPayload')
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
export class SapSyncErrorFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapSyncError | null>(null);

  // computed
  protected readonly formattedOccurredAt = computed(() => {
    const raw = this.initial()?.occurredAt;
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
