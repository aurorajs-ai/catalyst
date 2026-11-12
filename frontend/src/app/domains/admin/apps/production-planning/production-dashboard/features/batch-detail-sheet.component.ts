import { Component, computed, input, output } from '@angular/core';
import { StatusBadge } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDoorOpen, lucidePackage, lucidePlus, lucideScale } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { GramsToKgPipe, PRODUCTION_ORDER_STATUS_COLORS } from '../../shared';
import type { DashboardPosition, DashboardRoom } from '../data-access/production-dashboard.types';

/** Read-only batch card (code, product, rooms, target weight, status) + "new event" CTA, in a left sheet. */
@Component({
  selector: 'production-planning-batch-detail-sheet',
  providers: [
    provideTranslocoScope('production-planning'),
    provideIcons({ lucidePackage, lucideDoorOpen, lucideScale, lucidePlus }),
  ],
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmSheetImports,
    GramsToKgPipe,
    StatusBadge,
  ],
  template: `
    <hlm-sheet
      [state]="open() ? 'open' : 'closed'"
      side="left"
      (closed)="closed.emit()"
    >
      <hlm-sheet-content
        *hlmSheetPortal="let ctx"
        class="flex w-full flex-col sm:max-w-md [&>button]:size-10 md:[&>button]:size-8 [&>button_ng-icon]:text-2xl! md:[&>button_ng-icon]:text-base!"
      >
        <ng-container *transloco="let t; scope: 'production-planning'">
          <hlm-sheet-header>
            <h2
              class="text-3xl md:text-sm"
              hlmSheetTitle
            >
              {{ t('production-planning.dashboard.BatchDetail') }}
            </h2>
            @if (batch(); as batch) {
              <p
                class="text-lg md:text-sm"
                hlmSheetDescription
              >
                {{ batch.code }}
              </p>
            }
          </hlm-sheet-header>

          @if (batch(); as batch) {
            <div class="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-2">
              <div class="text-center">
                <p class="text-2xl font-bold">{{ batch.code }}</p>
                <p class="text-muted-foreground text-sm">
                  {{ t('production-planning.dashboard.BatchCode') }}
                </p>
              </div>

              <div class="flex items-center gap-4">
                <ng-icon
                  name="lucidePackage"
                  class="text-muted-foreground shrink-0 text-xl"
                />
                <div>
                  <p class="text-muted-foreground text-sm">
                    {{ t('production-planning.dashboard.Product') }}
                  </p>
                  <p class="text-lg font-medium">
                    {{ batch.productionOrderHeader?.product?.name }}
                    @if (batch.productionOrderHeader?.product?.reference; as reference) {
                      ({{ reference }})
                    }
                  </p>
                </div>
              </div>

              <div class="flex items-center gap-4">
                <ng-icon
                  name="lucideDoorOpen"
                  class="text-muted-foreground shrink-0 text-xl"
                />
                <div>
                  <p class="text-muted-foreground text-sm">
                    {{ t('production-planning.dashboard.Rooms') }}
                  </p>
                  <p class="text-lg font-medium">{{ roomNames() || '—' }}</p>
                </div>
              </div>

              <div class="flex items-center gap-4">
                <ng-icon
                  name="lucideScale"
                  class="text-muted-foreground shrink-0 text-xl"
                />
                <div>
                  <p class="text-muted-foreground text-sm">
                    {{ t('production-planning.dashboard.TargetWeight') }}
                  </p>
                  <p class="text-lg font-medium">{{ batch.totalEstimatedWeight | gramsToKg }} kg</p>
                </div>
              </div>

              <div class="flex items-center gap-4">
                <div>
                  <p class="text-muted-foreground mb-1 text-sm">
                    {{ t('production-planning.dashboard.Status') }}
                  </p>
                  <au-status-badge
                    [status]="batch.status"
                    [colors]="statusColors"
                    prefix="production-planning.production-order-position.Status"
                  />
                </div>
              </div>
            </div>

            <hlm-sheet-footer class="border-t px-4 py-4">
              <button
                class="h-14 w-full text-lg"
                hlmBtn
                (click)="newEventRequested.emit()"
              >
                <ng-icon
                  name="lucidePlus"
                  class="mr-2"
                />
                {{ t('production-planning.dashboard.NewEvent') }}
              </button>
            </hlm-sheet-footer>
          }
        </ng-container>
      </hlm-sheet-content>
    </hlm-sheet>
  `,
})
export class BatchDetailSheetComponent {
  readonly open = input(false);
  readonly batch = input<DashboardPosition | null>(null);
  readonly rooms = input<DashboardRoom[]>([]);

  protected readonly statusColors = PRODUCTION_ORDER_STATUS_COLORS;

  readonly closed = output<void>();
  readonly newEventRequested = output<void>();

  protected readonly roomNames = computed(() => {
    const batch = this.batch();
    if (!batch?.roomIds?.length) return '';
    const byId = new Map(this.rooms().map((room) => [room.id, room.name]));
    return batch.roomIds
      .map((id) => byId.get(id))
      .filter(Boolean)
      .join(', ');
  });
}
