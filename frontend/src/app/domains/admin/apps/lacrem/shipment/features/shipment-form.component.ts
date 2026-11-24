// ignored file
/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 *
 * MANUALLY MAINTAINED — vista de solo lectura (Shipment es log write-once).
 * Sin form(), validadores, submit ni output save.
 */
import { Component, computed, input, signal } from '@angular/core';
import { StatusBadge } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { type LacremShipment } from '@src/src/app/aurora.types';
import { SHIPMENT_STATUS_COLORS } from '../shipment.status-colors';

@Component({
  selector: 'au-shipment-form',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, StatusBadge],
  providers: [provideTranslocoScope('lacrem'), provideIcons({ lucideCopy, lucideCheck })],
  template: `
    <ng-container *transloco="let t; scope: 'lacrem'">
      <div class="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
        <!-- ExecutedAt -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">{{ t('lacrem.shipment.ExecutedAt') }}</span>
          <span class="text-sm font-medium">{{ formattedDate() }}</span>
        </div>

        <!-- Status -->
        <div class="flex flex-col items-start gap-1">
          <span class="text-muted-foreground text-xs">{{ t('lacrem.shipment.Status') }}</span>
          <au-status-badge
            [status]="initial()?.status"
            [colors]="statusColors"
            prefix="lacrem.shipment.Status"
          />
        </div>

        <!-- AttemptNumber -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">
            {{ t('lacrem.shipment.AttemptNumber') }}
          </span>
          <span class="text-sm font-medium">{{ initial()?.attemptNumber ?? '—' }}</span>
        </div>

        <!-- Response -->
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">{{ t('lacrem.shipment.Response') }}</span>
          <span class="text-sm font-medium break-words">{{ initial()?.response ?? '—' }}</span>
        </div>

        <!-- Payload — full width, JSON viewer -->
        <div class="col-span-1 flex flex-col gap-1 md:col-span-2">
          <div class="flex items-center justify-between">
            <span class="text-muted-foreground text-xs">{{ t('lacrem.shipment.Payload') }}</span>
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
                  copied() ? t('lacrem.shipment.PayloadCopied') : t('lacrem.shipment.CopyPayload')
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
export class ShipmentFormComponent {
  // inputs
  readonly initial = input<LacremShipment | null>(null);

  protected readonly statusColors = SHIPMENT_STATUS_COLORS;

  // computed

  protected readonly formattedDate = computed(() => {
    const raw = this.initial()?.executedAt;
    if (!raw) return '—';
    const d = new Date(raw);
    return isNaN(d.getTime()) ? raw : d.toLocaleString();
  });

  protected readonly formattedPayload = computed(() => {
    const raw = this.initial()?.payload;
    if (raw === null || raw === undefined) return '—';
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
    if (value === '—') return;
    await navigator.clipboard.writeText(value);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
