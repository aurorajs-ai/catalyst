import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrentAccountService, listContainerClass, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLayoutList, lucideMoreHorizontal, lucideRefreshCw } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmProgressImports } from '@spartan-ng/helm/progress';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { lastValueFrom } from 'rxjs';
import {
  QUEUE_STATUS_DOT,
  QUEUE_STATUS_TEXT,
  type QueueManagerQueueSummary,
} from '../../queue-manager.types';
import { QueueService } from '../data-access/queue.service';
import { useQueuePolling } from '../data-access/use-queue-polling';

/** Pair of confirm-dialog open flags — one per destructive action type. */
type DestructiveAction = { queue: QueueManagerQueueSummary; mode: 'empty' | 'obliterate' };

@Component({
  selector: 'au-queue-list',
  imports: [
    RouterLink,
    TranslocoDirective,
    NgIcon,
    HlmCardImports,
    HlmProgressImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmInputImports,
    HlmDropdownMenuImports,
    HlmSeparatorImports,
    HlmAlertDialogImports,
  ],
  providers: [
    provideIcons({ lucideLayoutList, lucideMoreHorizontal, lucideRefreshCw }),
    provideTranslocoScope('queue-manager'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'queue-manager'"
      [class]="containerClass"
    >
      <!-- Page header -->
      <div class="mb-2 flex items-center justify-between gap-4">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideLayoutList"
              class="text-[1em]"
            />
            {{ t('queue-manager.queue.Title') }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">{{ t('queue-manager.queue.Subtitle') }}</p>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <button
            hlmBtn
            size="sm"
            variant="outline"
            (click)="polling.refresh()"
          >
            <ng-icon
              name="lucideRefreshCw"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('queue-manager.queue.Refresh') }}</span>
          </button>
        </div>
      </div>

      <!-- Redis KPI tiles -->
      @if (polling.error() && !polling.redisStats()) {
        <p class="text-muted-foreground mt-6 py-4 text-center text-sm">
          {{ t('queue-manager.queue.LoadError') }}
        </p>
      } @else if (polling.redisStats()) {
        <div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <!-- Memory usage -->
          <div
            hlmCard
            size="sm"
          >
            <div hlmCardHeader>
              <p hlmCardDescription>{{ t('queue-manager.redis.MemoryUsed') }}</p>
              <p hlmCardTitle>{{ formatBytes(polling.redisStats()!.memory.used) }}</p>
            </div>
            <div hlmCardContent>
              <hlm-progress
                class="h-1.5"
                [value]="memoryPercent()"
                max="100"
              >
                <hlm-progress-indicator />
              </hlm-progress>
              <p class="text-muted-foreground mt-1 text-xs">
                {{ memoryPercent() }}% {{ t('queue-manager.redis.Of') }}
                {{ formatBytes(polling.redisStats()!.memory.total) }}
              </p>
            </div>
          </div>
          <!-- Peak memory -->
          <div
            hlmCard
            size="sm"
          >
            <div hlmCardHeader>
              <p hlmCardDescription>{{ t('queue-manager.redis.PeakMemory') }}</p>
              <p hlmCardTitle>{{ formatBytes(polling.redisStats()!.memory.peak) }}</p>
            </div>
          </div>
          <!-- Fragmentation -->
          <div
            hlmCard
            size="sm"
          >
            <div hlmCardHeader>
              <p hlmCardDescription>{{ t('queue-manager.redis.Fragmentation') }}</p>
              <p hlmCardTitle>
                {{ polling.redisStats()!.memory.fragmentationRatio.toFixed(2) }}
              </p>
            </div>
          </div>
          <!-- Connected clients -->
          <div
            hlmCard
            size="sm"
          >
            <div hlmCardHeader>
              <p hlmCardDescription>{{ t('queue-manager.redis.ConnectedClients') }}</p>
              <p hlmCardTitle>{{ polling.redisStats()!.clients.connected }}</p>
            </div>
          </div>
          <!-- Blocked clients -->
          <div
            hlmCard
            size="sm"
          >
            <div hlmCardHeader>
              <p hlmCardDescription>{{ t('queue-manager.redis.BlockedClients') }}</p>
              <p hlmCardTitle>{{ polling.redisStats()!.clients.blocked }}</p>
            </div>
          </div>
          <!-- Version / uptime -->
          <div
            hlmCard
            size="sm"
          >
            <div hlmCardHeader>
              <p hlmCardDescription>{{ t('queue-manager.redis.Version') }}</p>
              <p hlmCardTitle>{{ polling.redisStats()!.version }}</p>
            </div>
            <div hlmCardContent>
              <p class="text-muted-foreground text-xs">
                {{ t('queue-manager.redis.Uptime') }}:
                {{ formatUptime(polling.redisStats()!.uptime) }}
              </p>
            </div>
          </div>
        </div>
      }

      <!-- Filter input -->
      <div class="mt-6 flex items-center gap-2">
        <input
          class="w-full md:w-80"
          [placeholder]="t('FilterPlaceholder')"
          [value]="filter()"
          hlmInput
          (input)="filter.set($any($event.target).value)"
        />
      </div>

      <!-- Queue table -->
      <div class="overflow-auto rounded-md border">
        <table class="w-full text-sm">
          <thead class="bg-muted sticky top-0 z-10">
            <tr class="border-b">
              <th class="w-[50px] px-2 py-3 text-left font-medium"></th>
              <th class="px-3 py-3 text-left font-medium">
                {{ t('queue-manager.queue.Name') }}
              </th>
              <th class="px-3 py-3 text-right font-medium">
                <span
                  [class]="'mr-1 inline-block size-2 rounded-full ' + statusDot['active']"
                ></span>
                {{ t('queue-manager.queue.Active') }}
              </th>
              <th class="px-3 py-3 text-right font-medium">
                <span
                  [class]="'mr-1 inline-block size-2 rounded-full ' + statusDot['waiting']"
                ></span>
                {{ t('queue-manager.queue.Waiting') }}
              </th>
              <th class="px-3 py-3 text-right font-medium">
                <span
                  [class]="'mr-1 inline-block size-2 rounded-full ' + statusDot['delayed']"
                ></span>
                {{ t('queue-manager.queue.Delayed') }}
              </th>
              <th class="px-3 py-3 text-right font-medium">
                <span
                  [class]="'mr-1 inline-block size-2 rounded-full ' + statusDot['failed']"
                ></span>
                {{ t('queue-manager.queue.Failed') }}
              </th>
              <th class="px-3 py-3 text-right font-medium">
                <span
                  [class]="'mr-1 inline-block size-2 rounded-full ' + statusDot['completed']"
                ></span>
                {{ t('queue-manager.queue.Completed') }}
              </th>
              <th class="px-3 py-3 text-left font-medium">
                {{ t('queue-manager.queue.Status') }}
              </th>
            </tr>
          </thead>
          <tbody>
            @if (polling.error() && filteredQueues().length === 0) {
              <!-- Error state: Redis unreachable and no existing data to show -->
              <tr>
                <td
                  class="text-muted-foreground px-3 py-8 text-center"
                  colspan="8"
                >
                  {{ t('queue-manager.queue.LoadError') }}
                </td>
              </tr>
            } @else if (filteredQueues().length === 0) {
              <tr>
                <td
                  class="text-muted-foreground px-3 py-8 text-center"
                  colspan="8"
                >
                  {{ t('queue-manager.queue.NoQueuesFound') }}
                </td>
              </tr>
            } @else {
              @for (queue of filteredQueues(); track queue.name) {
                <tr class="hover:bg-muted/50 border-b transition-colors">
                  <!-- Actions column -->
                  <td class="w-[50px] px-2 py-2">
                    @if (canOperate() || canDestroy()) {
                      <div class="flex">
                        <button
                          class="h-6 w-6 p-0.5"
                          [hlmDropdownMenuTrigger]="rowMenu"
                          align="start"
                          hlmBtn
                          variant="ghost"
                        >
                          <ng-icon name="lucideMoreHorizontal" />
                          <span class="sr-only">{{ t('OpenMenu') }}</span>
                        </button>
                        <ng-template #rowMenu>
                          <hlm-dropdown-menu class="w-48">
                            @if (canOperate()) {
                              <button
                                hlmDropdownMenuItem
                                (click)="onTogglePause(queue)"
                              >
                                {{
                                  queue.isPaused
                                    ? t('queue-manager.queue.Resume')
                                    : t('queue-manager.queue.Pause')
                                }}
                              </button>
                              <button
                                hlmDropdownMenuItem
                                (click)="onRetryAll(queue)"
                              >
                                {{ t('queue-manager.queue.RetryAll') }}
                              </button>
                            }
                            @if (canDestroy()) {
                              <hlm-dropdown-menu-separator />
                              <button
                                class="text-destructive"
                                hlmDropdownMenuItem
                                (click)="openDestructive(queue, 'empty')"
                              >
                                {{ t('queue-manager.queue.Empty') }}
                              </button>
                              <button
                                class="text-destructive"
                                [disabled]="!queue.isPaused"
                                hlmDropdownMenuItem
                                (click)="openDestructive(queue, 'obliterate')"
                              >
                                {{ t('queue-manager.queue.Obliterate') }}
                              </button>
                            }
                          </hlm-dropdown-menu>
                        </ng-template>
                      </div>
                    }
                  </td>
                  <!-- Name (link to detail) -->
                  <td class="px-3 py-2">
                    <a
                      class="hover:text-primary font-medium underline-offset-2 hover:underline"
                      [routerLink]="['/queue-manager/queue', queue.name]"
                    >
                      {{ queue.name }}
                    </a>
                  </td>
                  <td class="px-3 py-2 text-right">
                    <span
                      [class]="
                        queue.counts.active > 0 ? 'font-semibold ' + statusText['active'] : ''
                      "
                    >
                      {{ queue.counts.active }}
                    </span>
                  </td>
                  <td class="px-3 py-2 text-right">
                    <span
                      [class]="
                        queue.counts.waiting > 0 ? 'font-semibold ' + statusText['waiting'] : ''
                      "
                    >
                      {{ queue.counts.waiting }}
                    </span>
                  </td>
                  <td class="px-3 py-2 text-right">
                    <span
                      [class]="
                        queue.counts.delayed > 0 ? 'font-semibold ' + statusText['delayed'] : ''
                      "
                    >
                      {{ queue.counts.delayed }}
                    </span>
                  </td>
                  <td class="px-3 py-2 text-right">
                    <span
                      [class]="
                        queue.counts.failed > 0 ? 'font-semibold ' + statusText['failed'] : ''
                      "
                    >
                      {{ queue.counts.failed }}
                    </span>
                  </td>
                  <td class="px-3 py-2 text-right">
                    <span
                      [class]="
                        queue.counts.completed > 0 ? 'font-semibold ' + statusText['completed'] : ''
                      "
                    >
                      {{ queue.counts.completed }}
                    </span>
                  </td>
                  <td class="px-3 py-2">
                    @if (queue.isPaused) {
                      <span
                        hlmBadge
                        variant="secondary"
                      >
                        {{ t('queue-manager.queue.Paused') }}
                      </span>
                    } @else {
                      <span
                        hlmBadge
                        variant="default"
                      >
                        {{ t('queue-manager.queue.Running') }}
                      </span>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <!-- Empty / Obliterate confirmation (single shared dialog, mode-switched) -->
      <hlm-alert-dialog
        [state]="confirmOpen() ? 'open' : 'closed'"
        (closed)="confirmOpen.set(false)"
      >
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{
                pendingAction()?.mode === 'obliterate'
                  ? t('queue-manager.queue.ObliterateConfirmTitle')
                  : t('queue-manager.queue.EmptyConfirmTitle')
              }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                pendingAction()?.mode === 'obliterate'
                  ? t('queue-manager.queue.ObliterateConfirmDescription', {
                      name: pendingAction()?.queue?.name,
                    })
                  : t('queue-manager.queue.EmptyConfirmDescription', {
                      name: pendingAction()?.queue?.name,
                    })
              }}
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              hlmAlertDialogAction
              (click)="onConfirmDestructive(); ctx.close()"
            >
              {{
                pendingAction()?.mode === 'obliterate'
                  ? t('queue-manager.queue.Obliterate')
                  : t('queue-manager.queue.Empty')
              }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export default class QueueListComponent {
  private readonly transloco = inject(TranslocoService);
  private readonly queueService = inject(QueueService);
  private readonly account = inject(CurrentAccountService);

  protected readonly containerClass = listContainerClass('standalone');
  protected readonly statusDot = QUEUE_STATUS_DOT;
  protected readonly statusText = QUEUE_STATUS_TEXT;
  // breadcrumb registration (translation key to be added to navigation i18n)
  private readonly _breadcrumbs = useBreadcrumbs([{ translation: 'navigation.QueueManager' }]);

  // Live polling
  protected readonly polling = useQueuePolling();

  // Search filter
  protected readonly filter = signal('');

  // Permission gates
  protected readonly canOperate = computed(() =>
    this.account.hasPermission('queue-manager.operate'),
  );
  protected readonly canDestroy = computed(() =>
    this.account.hasPermission('queue-manager.destroy'),
  );

  // Filtered queues derived from polled data + filter input
  protected readonly filteredQueues = computed(() => {
    const f = this.filter().toLowerCase().trim();
    return f
      ? this.polling.queues().filter((q) => q.name.toLowerCase().includes(f))
      : this.polling.queues();
  });

  // Redis KPI derived value
  protected readonly memoryPercent = computed(() => {
    const stats = this.polling.redisStats();
    if (!stats || stats.memory.total === 0) return 0;
    return Math.round((stats.memory.used / stats.memory.total) * 100);
  });

  // Destructive action dialog state
  protected readonly confirmOpen = signal(false);
  protected readonly pendingAction = signal<DestructiveAction | null>(null);

  // ─── Action handlers ───────────────────────────────────────────────────────

  async onTogglePause(queue: QueueManagerQueueSummary): Promise<void> {
    try {
      if (queue.isPaused) {
        await lastValueFrom(this.queueService.resumeQueue(queue.name));
        toast.success(this.transloco.translate('queue-manager.queue.ResumedSuccess'));
      } else {
        await lastValueFrom(this.queueService.pauseQueue(queue.name));
        toast.success(this.transloco.translate('queue-manager.queue.PausedSuccess'));
      }
      this.polling.refresh();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  async onRetryAll(queue: QueueManagerQueueSummary): Promise<void> {
    try {
      await lastValueFrom(this.queueService.retryAllJobs(queue.name));
      toast.success(this.transloco.translate('queue-manager.queue.RetryAllSuccess'));
      this.polling.refresh();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  openDestructive(queue: QueueManagerQueueSummary, mode: 'empty' | 'obliterate'): void {
    this.pendingAction.set({ queue, mode });
    this.confirmOpen.set(true);
  }

  async onConfirmDestructive(): Promise<void> {
    const action = this.pendingAction();
    if (!action) return;
    try {
      if (action.mode === 'empty') {
        await lastValueFrom(this.queueService.emptyQueue(action.queue.name));
        toast.success(this.transloco.translate('queue-manager.queue.EmptySuccess'));
      } else {
        await lastValueFrom(this.queueService.obliterateQueue(action.queue.name));
        toast.success(this.transloco.translate('queue-manager.queue.ObliterateSuccess'));
      }
      this.polling.refresh();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.pendingAction.set(null);
      this.confirmOpen.set(false);
    }
  }

  // ─── Display helpers ───────────────────────────────────────────────────────

  protected formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / k ** i).toFixed(1))} ${sizes[i]}`;
  }

  protected formatUptime(seconds: number): string {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    if (d > 0) return `${d}d ${h}h`;
    const m = Math.floor((seconds % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }
}
