import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlay } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import {
  autoSelectedEquipmentId,
  compatibleEquipments,
  type PositionEquipmentEntry,
} from '../data-access/event-form.derive';
import type { DashboardProcess, DashboardRoom } from '../data-access/production-dashboard.types';

export interface NewEventSelection {
  processId: string;
  roomId: string | null;
  equipmentId: string | null;
}

/**
 * Glove-friendly new-event form in a right sheet: big touch targets, chained
 * process -> room (optional) -> equipment selection. The equipment select
 * only shows when the position's `equipments` jsonb SNAPSHOT contains at
 * least one equipment covering the chosen process, auto-selecting a single
 * match (see `event-form.derive.ts`, unit-tested).
 */
@Component({
  selector: 'production-planning-event-form-sheet',
  providers: [provideTranslocoScope('production-planning'), provideIcons({ lucidePlay })],
  imports: [
    FormsModule,
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmNativeSelectImports,
    HlmSheetImports,
  ],
  template: `
    <hlm-sheet
      [state]="open() ? 'open' : 'closed'"
      side="right"
      (closed)="closed.emit()"
    >
      <hlm-sheet-content
        *hlmSheetPortal="let ctx"
        class="flex w-full flex-col sm:max-w-md"
      >
        <ng-container *transloco="let t; scope: 'production-planning'">
          <hlm-sheet-header>
            <h2 hlmSheetTitle>{{ t('production-planning.dashboard.NewEvent') }}</h2>
            <p hlmSheetDescription>
              {{ t('production-planning.dashboard.NewEventDescription') }}
            </p>
          </hlm-sheet-header>

          <div class="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-2">
            <!-- Process (required) -->
            <label class="flex flex-col gap-2">
              <span class="text-base font-medium">
                {{ t('production-planning.dashboard.Process') }}
              </span>
              <select
                class="h-14 text-lg"
                [ngModel]="processId()"
                hlmNativeSelect
                (ngModelChange)="selectProcess($event)"
              >
                <option
                  value=""
                  disabled
                >
                  {{ t('production-planning.dashboard.SelectProcess') }}
                </option>
                @for (process of processes(); track process.id) {
                  <option [value]="process.id">{{ process.name }}</option>
                }
              </select>
            </label>

            <!-- Room (optional) -->
            <label class="flex flex-col gap-2">
              <span class="text-base font-medium">
                {{ t('production-planning.dashboard.Room') }}
              </span>
              <select
                class="h-14 text-lg"
                [ngModel]="roomId()"
                hlmNativeSelect
                (ngModelChange)="roomId.set($event || null)"
              >
                <option value="">{{ t('production-planning.dashboard.NoRoom') }}</option>
                @for (room of rooms(); track room.id) {
                  <option [value]="room.id">{{ room.name }}</option>
                }
              </select>
            </label>

            <!-- Equipment (only with compatible snapshot equipments) -->
            @if (showEquipmentSelector()) {
              <label class="flex flex-col gap-2">
                <span class="text-base font-medium">
                  {{ t('production-planning.dashboard.Equipment') }}
                </span>
                <select
                  class="h-14 text-lg"
                  [ngModel]="equipmentId()"
                  hlmNativeSelect
                  (ngModelChange)="equipmentId.set($event || null)"
                >
                  <option value="">
                    {{ t('production-planning.dashboard.SelectEquipment') }}
                  </option>
                  @for (entry of filteredEquipments(); track entry.equipmentId) {
                    <option [value]="entry.equipmentId">
                      {{ entry.equipmentName
                      }}{{ entry.equipmentFormatName ? ' — ' + entry.equipmentFormatName : '' }}
                    </option>
                  }
                </select>
              </label>
            }
          </div>

          <hlm-sheet-footer class="border-t px-4 py-4">
            <button
              class="h-16 w-full text-xl"
              hlmBtn
              [disabled]="!processId()"
              (click)="create()"
            >
              <ng-icon
                name="lucidePlay"
                class="mr-2"
              />
              {{ t('production-planning.dashboard.CreateEvent') }}
            </button>
          </hlm-sheet-footer>
        </ng-container>
      </hlm-sheet-content>
    </hlm-sheet>
  `,
})
export class EventFormSheetComponent {
  readonly open = input(false);
  readonly batchId = input<string | null>(null);
  readonly processes = input<DashboardProcess[]>([]);
  readonly rooms = input<DashboardRoom[]>([]);
  readonly equipments = input<PositionEquipmentEntry[]>([]);

  readonly closed = output<void>();
  readonly createRequested = output<NewEventSelection>();

  protected readonly processId = signal<string>('');
  protected readonly roomId = signal<string | null>(null);
  protected readonly equipmentId = signal<string | null>(null);

  protected readonly filteredEquipments = computed(() =>
    compatibleEquipments(this.equipments(), this.processId() || null),
  );

  protected readonly showEquipmentSelector = computed(() => this.filteredEquipments().length > 0);

  constructor() {
    // Reset the form whenever the target batch changes.
    effect(() => {
      this.batchId();
      this.processId.set('');
      this.roomId.set(null);
      this.equipmentId.set(null);
    });
  }

  protected selectProcess(processId: string): void {
    this.processId.set(processId);
    // Chained selection: changing the process re-derives the equipment; a
    // single compatible equipment is auto-selected (tested in event-form.derive.spec).
    this.equipmentId.set(autoSelectedEquipmentId(this.filteredEquipments()));
  }

  protected create(): void {
    const processId = this.processId();
    if (!processId) return;
    this.createRequested.emit({
      processId,
      roomId: this.roomId(),
      equipmentId: this.equipmentId(),
    });
  }
}
