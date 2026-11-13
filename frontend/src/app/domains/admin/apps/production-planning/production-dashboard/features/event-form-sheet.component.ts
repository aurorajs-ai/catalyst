import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlay } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSelectImports } from '@spartan-ng/helm/select';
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
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmSelectImports, HlmSheetImports],
  template: `
    <hlm-sheet
      [state]="open() ? 'open' : 'closed'"
      side="right"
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
              {{ t('production-planning.dashboard.NewEvent') }}
            </h2>
            <p
              class="text-lg md:text-sm"
              hlmSheetDescription
            >
              {{ t('production-planning.dashboard.NewEventDescription') }}
            </p>
          </hlm-sheet-header>

          <div class="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-2">
            <!-- Process (required) -->
            <div class="flex flex-col gap-2">
              <label
                class="text-base font-medium"
                for="event-process"
              >
                {{ t('production-planning.dashboard.Process') }}
              </label>
              <hlm-select
                [itemToString]="processLabel"
                [value]="processId() || null"
                (valueChange)="selectProcess($any($event) ?? '')"
              >
                <hlm-select-trigger
                  class="w-full text-lg data-[size=default]:h-14"
                  buttonId="event-process"
                >
                  <hlm-select-value
                    placeholder="{{ t('production-planning.dashboard.SelectProcess') }}"
                  />
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  @for (process of processes(); track process.id) {
                    <hlm-select-item
                      class="min-h-14 text-lg"
                      [value]="process.id"
                    >
                      {{ process.name }}
                    </hlm-select-item>
                  }
                </hlm-select-content>
              </hlm-select>
            </div>

            <!-- Room (optional) -->
            <div class="flex flex-col gap-2">
              <label
                class="text-base font-medium"
                for="event-room"
              >
                {{ t('production-planning.dashboard.Room') }}
              </label>
              <hlm-select
                [itemToString]="roomLabel"
                [value]="roomId() ?? ''"
                (valueChange)="roomId.set($any($event) || null)"
              >
                <hlm-select-trigger
                  class="w-full text-lg data-[size=default]:h-14"
                  buttonId="event-room"
                >
                  <hlm-select-value placeholder="{{ t('production-planning.dashboard.NoRoom') }}" />
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  <hlm-select-item
                    class="min-h-14 text-lg"
                    value=""
                  >
                    {{ t('production-planning.dashboard.NoRoom') }}
                  </hlm-select-item>
                  @for (room of rooms(); track room.id) {
                    <hlm-select-item
                      class="min-h-14 text-lg"
                      [value]="room.id"
                    >
                      {{ room.name }}
                    </hlm-select-item>
                  }
                </hlm-select-content>
              </hlm-select>
            </div>

            <!-- Equipment (only with compatible snapshot equipments) -->
            @if (showEquipmentSelector()) {
              <div class="flex flex-col gap-2">
                <label
                  class="text-base font-medium"
                  for="event-equipment"
                >
                  {{ t('production-planning.dashboard.Equipment') }}
                </label>
                <hlm-select
                  [itemToString]="equipmentLabel"
                  [value]="equipmentId() ?? ''"
                  (valueChange)="equipmentId.set($any($event) || null)"
                >
                  <hlm-select-trigger
                    class="w-full text-lg data-[size=default]:h-14"
                    buttonId="event-equipment"
                  >
                    <hlm-select-value
                      placeholder="{{ t('production-planning.dashboard.SelectEquipment') }}"
                    />
                  </hlm-select-trigger>
                  <hlm-select-content *hlmSelectPortal>
                    <hlm-select-item
                      class="min-h-14 text-lg"
                      value=""
                    >
                      {{ t('production-planning.dashboard.SelectEquipment') }}
                    </hlm-select-item>
                    @for (entry of filteredEquipments(); track entry.equipmentId) {
                      <hlm-select-item
                        class="min-h-14 text-lg"
                        [value]="entry.equipmentId"
                      >
                        {{ equipmentLabel(entry.equipmentId) }}
                      </hlm-select-item>
                    }
                  </hlm-select-content>
                </hlm-select>
              </div>
            }
          </div>

          <hlm-sheet-footer class="border-t px-4 py-4">
            <button
              class="h-16 w-full text-xl"
              [disabled]="!processId()"
              hlmBtn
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
  private readonly transloco = inject(TranslocoService);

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

  // itemToString feeds the trigger label; the empty value is the "no room" / "no equipment" option
  protected readonly processLabel = (id: string | null): string =>
    this.processes().find((process) => process.id === id)?.name ?? '';

  protected readonly roomLabel = (id: string | null): string =>
    id
      ? (this.rooms().find((room) => room.id === id)?.name ?? '')
      : this.transloco.translate('production-planning.dashboard.NoRoom');

  protected readonly equipmentLabel = (id: string | null): string => {
    const entry = this.filteredEquipments().find((item) => item.equipmentId === id);
    if (!entry)
      return id ? '' : this.transloco.translate('production-planning.dashboard.SelectEquipment');
    return entry.equipmentFormatName
      ? `${entry.equipmentName} — ${entry.equipmentFormatName}`
      : entry.equipmentName;
  };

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
