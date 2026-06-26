import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { CurrentAccountService, listContainerClass, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideLayoutList,
  lucideRefreshCw,
  lucideTrash2,
  lucideZap,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { interval, lastValueFrom } from 'rxjs';
import {
  formatRetentionAge,
  getCountForStatus,
  JOB_STATUSES,
  type JobStatus,
  QUEUE_STATUS_DOT,
  type QueueManagerJob,
  type QueueManagerJobJson,
  type QueueManagerPaginatedJobs,
  type QueueManagerQueueSummary,
  type QueueManagerRetention,
} from '../../queue-manager.types';
import { QueueService } from '../data-access/queue.service';
import { POLLING_INTERVAL_MS } from '../data-access/use-queue-polling';
import { JobDataDialogComponent, type JobDialogResult } from './job-data-dialog.component';
import { JobDrawerComponent } from './job-drawer.component';

const DEFAULT_PAGE_SIZE = 20;

@Component({
  selector: 'au-queue-detail',
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmTabsImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmAlertDialogImports,
    JobDrawerComponent,
    JobDataDialogComponent,
  ],
  providers: [
    provideIcons({ lucideLayoutList, lucideRefreshCw, lucideArrowLeft, lucideTrash2, lucideZap }),
    provideTranslocoScope('queue-manager'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'queue-manager'"
      [class]="containerClass"
    >
      <!-- Page header — standard structure matching dashboard/sap-event-log -->
      <div class="mb-2 flex items-center justify-between gap-4">
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideLayoutList"
              class="text-[1em]"
            />
            {{ queueName() }}
            @if (queue()?.isPaused) {
              <span
                class="ml-2"
                hlmBadge
                variant="secondary"
              >
                {{ t('queue-manager.queue.Paused') }}
              </span>
            }
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">
            {{ t('queue-manager.queue.DetailSubtitle') }}
          </p>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <!-- Back -->
          <button
            hlmBtn
            size="sm"
            variant="outline"
            (click)="goBack()"
          >
            <ng-icon
              name="lucideArrowLeft"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('Back') }}</span>
          </button>

          <!-- Queue-level actions (operate permission) -->
          @if (canOperate()) {
            <button
              hlmBtn
              size="sm"
              variant="outline"
              (click)="onTogglePause()"
            >
              {{
                queue()?.isPaused ? t('queue-manager.queue.Resume') : t('queue-manager.queue.Pause')
              }}
            </button>
            <button
              hlmBtn
              size="sm"
              variant="outline"
              (click)="onRetryAll()"
            >
              {{ t('queue-manager.queue.RetryAll') }}
            </button>
          }

          <!-- Queue-level destructive actions (destroy permission) -->
          @if (canDestroy()) {
            <button
              hlmBtn
              size="sm"
              variant="destructive"
              (click)="openDestructive('empty')"
            >
              <ng-icon
                name="lucideTrash2"
                class="sm:mr-1"
              />
              <span class="hidden sm:inline">{{ t('queue-manager.queue.Empty') }}</span>
            </button>
            <button
              [disabled]="!queue()?.isPaused"
              hlmBtn
              size="sm"
              variant="destructive"
              (click)="openDestructive('obliterate')"
            >
              <ng-icon
                name="lucideZap"
                class="sm:mr-1"
              />
              <span class="hidden sm:inline">{{ t('queue-manager.queue.Obliterate') }}</span>
            </button>
          }

          <!-- Refresh -->
          <button
            hlmBtn
            size="sm"
            variant="outline"
            (click)="refresh()"
          >
            <ng-icon
              name="lucideRefreshCw"
              class="sm:mr-1"
            />
            <span class="hidden sm:inline">{{ t('queue-manager.queue.Refresh') }}</span>
          </button>
        </div>
      </div>

      <!-- Status tabs with counts -->
      <hlm-tabs
        class="mt-6 block"
        [tab]="activeStatus()"
        (tabActivated)="onTabChange($event)"
      >
        <hlm-tabs-list class="flex-wrap">
          @for (status of statuses; track status) {
            <button
              [hlmTabsTrigger]="status"
              [value]="status"
            >
              <span [class]="'mr-1.5 inline-block size-2 rounded-full ' + statusDot[status]"></span>
              {{ t('queue-manager.status.' + status) }}
              @if (queue()) {
                <span
                  class="ml-1 h-4 min-w-4 text-xs"
                  hlmBadge
                  variant="secondary"
                >
                  {{ getCount(status) }}
                </span>
              }
            </button>
          }
        </hlm-tabs-list>

        @for (status of statuses; track status) {
          <div [hlmTabsContent]="status">
            <!-- Job table for this status -->
            <div class="mt-3 overflow-auto rounded-md border">
              <table class="w-full text-sm">
                <thead class="bg-muted sticky top-0 z-10">
                  <tr class="border-b">
                    <th class="px-3 py-3 text-left font-medium">
                      {{ t('queue-manager.job.Id') }}
                    </th>
                    <th class="px-3 py-3 text-left font-medium">
                      {{ t('queue-manager.job.Name') }}
                    </th>
                    <th class="px-3 py-3 text-right font-medium">
                      {{ t('queue-manager.job.Attempts') }}
                    </th>
                    <th class="px-3 py-3 text-left font-medium">
                      {{ t('queue-manager.job.Added') }}
                    </th>
                    <th class="px-3 py-3 text-left font-medium">
                      {{ t('queue-manager.job.State') }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  @if (
                    activeStatus() === status &&
                    errorJobs() &&
                    (paginatedJobs()?.jobs?.length ?? 0) === 0
                  ) {
                    <!-- Error state: only when there is no existing data to show -->
                    <tr>
                      <td
                        class="text-muted-foreground px-3 py-8 text-center"
                        colspan="5"
                      >
                        {{ t('queue-manager.job.LoadError') }}
                      </td>
                    </tr>
                  } @else if (
                    activeStatus() === status && (paginatedJobs()?.jobs?.length ?? 0) === 0
                  ) {
                    <!-- Empty state: load done, no error, truly no rows -->
                    <tr>
                      <td
                        class="text-muted-foreground px-3 py-8 text-center"
                        colspan="5"
                      >
                        {{ t('queue-manager.job.NoJobsFound') }}
                      </td>
                    </tr>
                  } @else if (activeStatus() === status) {
                    @for (job of paginatedJobs()?.jobs ?? []; track job.id) {
                      <tr
                        class="hover:bg-muted/50 cursor-pointer border-b transition-colors"
                        (click)="onJobClick(job)"
                      >
                        <td class="px-3 py-2 font-mono text-xs">{{ job.id }}</td>
                        <td class="px-3 py-2">{{ job.name }}</td>
                        <td class="px-3 py-2 text-right">{{ job.attemptsMade }}</td>
                        <td class="px-3 py-2 text-xs">{{ formatDate(job.timestamp) }}</td>
                        <td class="px-3 py-2">
                          <span
                            [variant]="jobStateBadge(status)"
                            hlmBadge
                          >
                            {{ status }}
                          </span>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <!-- Retention policy note -->
            @if (activeStatus() === status && retentionParams()) {
              <p class="text-muted-foreground mt-2 text-xs">
                {{ t('queue-manager.job.RetentionNote', retentionParams()!) }}
              </p>
            }

            <!-- Pagination controls -->
            @if (activeStatus() === status && (paginatedJobs()?.totalCount ?? 0) > pageSize) {
              <div class="mt-1 flex items-center justify-between text-sm">
                <span class="text-muted-foreground">
                  {{
                    t('queue-manager.job.PageInfo', {
                      page: currentPage() + 1,
                      total: totalPages(),
                    })
                  }}
                </span>
                <div class="flex items-center gap-1">
                  <button
                    [disabled]="currentPage() === 0"
                    hlmBtn
                    variant="outline"
                    size="sm"
                    (click)="goToPage(currentPage() - 1)"
                  >
                    &lsaquo;
                  </button>
                  <button
                    [disabled]="currentPage() >= totalPages() - 1"
                    hlmBtn
                    variant="outline"
                    size="sm"
                    (click)="goToPage(currentPage() + 1)"
                  >
                    &rsaquo;
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </hlm-tabs>

      <!-- Job drawer -->
      <au-job-drawer
        [open]="drawerOpen()"
        [job]="selectedJob()"
        [loading]="loadingJob()"
        [queueName]="queueName()"
        [canOperate]="canOperate()"
        [canAuthor]="canAuthor()"
        (closed)="drawerOpen.set(false)"
        (requestDuplicate)="openDuplicate($event)"
        (requestEditData)="openEditData($event)"
        (refreshNeeded)="refresh()"
      />

      <!-- Duplicate / edit-data dialog -->
      <au-job-data-dialog
        [open]="dialogOpen()"
        [mode]="dialogMode()"
        [job]="dialogJob()"
        [saving]="savingDialog()"
        (save)="onDialogSave($event)"
        (cancel)="dialogOpen.set(false)"
      />

      <!-- Empty / Obliterate confirmation dialog -->
      <hlm-alert-dialog
        [state]="confirmOpen() ? 'open' : 'closed'"
        (closed)="confirmOpen.set(false)"
      >
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{
                pendingDestructive() === 'obliterate'
                  ? t('queue-manager.queue.ObliterateConfirmTitle')
                  : t('queue-manager.queue.EmptyConfirmTitle')
              }}
            </h2>
            <p hlmAlertDialogDescription>
              {{
                pendingDestructive() === 'obliterate'
                  ? t('queue-manager.queue.ObliterateConfirmDescription', { name: queueName() })
                  : t('queue-manager.queue.EmptyConfirmDescription', { name: queueName() })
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
                pendingDestructive() === 'obliterate'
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
export default class QueueDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly queueService = inject(QueueService);
  private readonly transloco = inject(TranslocoService);
  private readonly account = inject(CurrentAccountService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly containerClass = listContainerClass('standalone');
  protected readonly statuses = JOB_STATUSES;
  protected readonly pageSize = DEFAULT_PAGE_SIZE;
  protected readonly statusDot = QUEUE_STATUS_DOT;

  // Route param
  protected readonly queueName = signal('');

  // Queue summary (for tab counts + paused badge)
  protected readonly queue = signal<QueueManagerQueueSummary | null>(null);

  // Jobs pagination
  protected readonly activeStatus = signal<JobStatus>('latest');
  protected readonly currentPage = signal(0);
  protected readonly paginatedJobs = signal<QueueManagerPaginatedJobs | null>(null);
  /** True when the last fetch errored AND there is no previously-loaded data to show. */
  protected readonly errorJobs = signal(false);

  // Job drawer
  protected readonly drawerOpen = signal(false);
  protected readonly selectedJob = signal<QueueManagerJob | null>(null);
  protected readonly loadingJob = signal(false);

  // Duplicate / edit dialog
  protected readonly dialogOpen = signal(false);
  protected readonly dialogMode = signal<'duplicate' | 'edit'>('duplicate');
  protected readonly dialogJob = signal<QueueManagerJobJson | null>(null);
  protected readonly savingDialog = signal(false);

  // Destructive confirm dialog
  protected readonly confirmOpen = signal(false);
  protected readonly pendingDestructive = signal<'empty' | 'obliterate' | null>(null);

  // Breadcrumbs
  private readonly _breadcrumbs = useBreadcrumbs([
    { translation: 'navigation.QueueManager', link: '/queue-manager' },
    { translation: 'navigation.QueueDetail' },
  ]);

  // Permission gates
  protected readonly canOperate = computed(() =>
    this.account.hasPermission('queue-manager.operate'),
  );
  protected readonly canAuthor = computed(() => this.account.hasPermission('queue-manager.author'));
  protected readonly canDestroy = computed(() =>
    this.account.hasPermission('queue-manager.destroy'),
  );

  // Derived pagination
  protected readonly totalPages = computed(() =>
    Math.ceil((this.paginatedJobs()?.totalCount ?? 0) / this.pageSize),
  );

  /** Returns the retention params for the active tab's policy note, or null if no policy. */
  protected readonly retentionParams = computed<{ count: number; age: string } | null>(() => {
    const status = this.activeStatus();
    const retention: QueueManagerRetention | null | undefined = this.queue()?.retention;
    if (!retention) return null;

    const window =
      status === 'completed' ? retention.completed : status === 'failed' ? retention.failed : null;

    if (!window) return null;
    const { count, age } = window;
    // The note template needs both values; show nothing if either is missing
    // (avoids a half-rendered sentence). Today's policy always sets both.
    if (count == null || age == null) return null;
    return { count, age: formatRetentionAge(age) };
  });

  ngOnInit(): void {
    this.queueName.set(this.route.snapshot.paramMap.get('name') ?? '');
    this.refresh();

    // Live polling — pause on hidden tab
    interval(POLLING_INTERVAL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!document.hidden) this.pollRefresh();
      });

    // Re-fetch when tab becomes visible
    const onVisibility = () => {
      if (!document.hidden) this.pollRefresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', onVisibility));
  }

  // ─── Navigation ────────────────────────────────────────────────────────────

  protected goBack(): void {
    this.router.navigate(['/queue-manager']);
  }

  // ─── Data loading ──────────────────────────────────────────────────────────

  protected refresh(): void {
    this.loadQueueSummary();
    this.loadJobs();
  }

  private pollRefresh(): void {
    this.loadQueueSummary();
    this.loadJobs();
  }

  private loadQueueSummary(): void {
    this.queueService.findQueue(this.queueName()).subscribe({
      next: (q) => this.queue.set(q),
      error: () => {},
    });
  }

  private loadJobs(): void {
    this.queueService
      // currentPage is 0-based in the UI; the backend paginates 1-based ((page-1)*pageSize).
      .paginateJobs(this.queueName(), this.activeStatus(), this.currentPage() + 1, this.pageSize)
      .subscribe({
        next: (data) => {
          this.paginatedJobs.set(data);
          this.errorJobs.set(false);
        },
        error: () => {
          // Only surface the error when there is no existing data to keep showing.
          if ((this.paginatedJobs()?.jobs?.length ?? 0) === 0) this.errorJobs.set(true);
        },
      });
  }

  // ─── Tab / pagination ──────────────────────────────────────────────────────

  protected onTabChange(status: string): void {
    this.activeStatus.set(status as JobStatus);
    this.currentPage.set(0);
    // Do NOT clear paginatedJobs here — keep previous rows visible until new
    // data arrives to avoid a flash of empty state when switching tabs.
    this.loadJobs();
  }

  protected goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadJobs();
  }

  // ─── Queue-level actions ───────────────────────────────────────────────────

  async onTogglePause(): Promise<void> {
    const q = this.queue();
    if (!q) return;
    try {
      if (q.isPaused) {
        await lastValueFrom(this.queueService.resumeQueue(this.queueName()));
        toast.success(this.transloco.translate('queue-manager.queue.ResumedSuccess'));
      } else {
        await lastValueFrom(this.queueService.pauseQueue(this.queueName()));
        toast.success(this.transloco.translate('queue-manager.queue.PausedSuccess'));
      }
      this.refresh();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  async onRetryAll(): Promise<void> {
    try {
      await lastValueFrom(this.queueService.retryAllJobs(this.queueName()));
      toast.success(this.transloco.translate('queue-manager.queue.RetryAllSuccess'));
      this.refresh();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  openDestructive(mode: 'empty' | 'obliterate'): void {
    this.pendingDestructive.set(mode);
    this.confirmOpen.set(true);
  }

  async onConfirmDestructive(): Promise<void> {
    const mode = this.pendingDestructive();
    if (!mode) return;
    try {
      if (mode === 'empty') {
        await lastValueFrom(this.queueService.emptyQueue(this.queueName()));
        toast.success(this.transloco.translate('queue-manager.queue.EmptySuccess'));
      } else {
        await lastValueFrom(this.queueService.obliterateQueue(this.queueName()));
        toast.success(this.transloco.translate('queue-manager.queue.ObliterateSuccess'));
      }
      this.refresh();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.pendingDestructive.set(null);
      this.confirmOpen.set(false);
    }
  }

  // ─── Job drawer ────────────────────────────────────────────────────────────

  protected onJobClick(job: QueueManagerJobJson): void {
    this.drawerOpen.set(true);
    this.selectedJob.set(null);
    this.loadingJob.set(true);
    this.queueService.findJob(this.queueName(), job.id!).subscribe({
      next: (detail) => {
        this.selectedJob.set(detail);
        this.loadingJob.set(false);
      },
      error: () => this.loadingJob.set(false),
    });
  }

  // ─── Duplicate / edit dialog ───────────────────────────────────────────────

  protected openDuplicate(job: QueueManagerJobJson): void {
    this.dialogMode.set('duplicate');
    this.dialogJob.set(job);
    this.dialogOpen.set(true);
  }

  protected openEditData(job: QueueManagerJobJson): void {
    this.dialogMode.set('edit');
    this.dialogJob.set(job);
    this.dialogOpen.set(true);
  }

  async onDialogSave(result: JobDialogResult): Promise<void> {
    const job = this.dialogJob();
    if (!job) return;
    this.savingDialog.set(true);
    try {
      if (result.mode === 'duplicate') {
        await lastValueFrom(
          this.queueService.duplicateJob(
            this.queueName(),
            job.id!,
            result.name,
            result.data,
            result.opts,
          ),
        );
        toast.success(this.transloco.translate('queue-manager.job.DuplicateSuccess'));
      } else {
        await lastValueFrom(
          this.queueService.updateJobData(this.queueName(), job.id!, result.data),
        );
        toast.success(this.transloco.translate('queue-manager.job.EditDataSuccess'));
      }
      this.dialogOpen.set(false);
      this.refresh();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    } finally {
      this.savingDialog.set(false);
    }
  }

  // ─── Display helpers ───────────────────────────────────────────────────────

  protected getCount(status: JobStatus): number {
    const q = this.queue();
    return q ? getCountForStatus(q.counts, status) : 0;
  }

  protected jobStateBadge(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
    if (status === 'failed') return 'destructive';
    if (status === 'active') return 'default';
    if (status === 'completed') return 'secondary';
    return 'outline';
  }

  protected formatDate(ts: number): string {
    return new Date(ts).toLocaleString();
  }
}
