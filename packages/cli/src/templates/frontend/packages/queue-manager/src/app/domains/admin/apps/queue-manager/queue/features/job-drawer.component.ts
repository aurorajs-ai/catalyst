import { Component, computed, inject, input, output } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCheckCircle,
  lucideClock,
  lucideCopy,
  lucidePlay,
  lucideRefreshCw,
  lucideXCircle,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmScrollAreaImports } from '@spartan-ng/helm/scroll-area';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { lastValueFrom } from 'rxjs';
import type { QueueManagerJob } from '../../queue-manager.types';
import { canPromoteStatus, canRetryStatus, QUEUE_STATUS_DOT } from '../../queue-manager.types';
import { QueueService } from '../data-access/queue.service';

@Component({
  selector: 'au-job-drawer',
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmSheetImports,
    HlmButtonImports,
    HlmTabsImports,
    HlmBadgeImports,
    HlmSeparatorImports,
    HlmScrollAreaImports,
    HlmSkeletonImports,
    HlmAlertDialogImports,
  ],
  providers: [
    provideIcons({
      lucideClock,
      lucidePlay,
      lucideCheckCircle,
      lucideXCircle,
      lucideRefreshCw,
      lucideCopy,
    }),
    provideTranslocoScope('queue-manager'),
  ],
  template: `
    <hlm-sheet
      [state]="open() ? 'open' : 'closed'"
      side="right"
      (closed)="onClose()"
    >
      <hlm-sheet-content
        *hlmSheetPortal="let ctx"
        class="flex w-full flex-col sm:max-w-[33.333%]!"
      >
        <ng-container *transloco="let t; scope: 'queue-manager'">
          <hlm-sheet-header>
            <h2 hlmSheetTitle>
              {{ t('queue-manager.job.DetailTitle') }}
            </h2>
            @if (job()) {
              <p hlmSheetDescription>
                {{ t('queue-manager.job.Id') }}:
                <span class="font-mono text-xs">{{ job()!.json.id }}</span>
              </p>
            }
          </hlm-sheet-header>

          <hlm-separator />

          @if (loading()) {
            <div class="space-y-3 px-6 py-4">
              <hlm-skeleton class="h-4 w-32" />
              <hlm-skeleton class="h-20 w-full" />
              <hlm-skeleton class="h-4 w-full" />
            </div>
          } @else if (!job()) {
            <div class="text-muted-foreground px-6 py-8 text-center text-sm">
              {{ t('queue-manager.job.NotFound') }}
            </div>
          } @else {
            <!-- Lifecycle timeline -->
            <div class="px-6 py-4">
              <p class="text-muted-foreground mb-3 text-xs font-medium tracking-wide uppercase">
                {{ t('queue-manager.job.Lifecycle') }}
              </p>
              <ol class="border-border relative ms-3 border-s">
                <!-- Added -->
                <li class="ms-6 mb-4">
                  <span
                    class="bg-primary ring-background absolute -start-3 flex size-6 items-center justify-center rounded-full ring-2"
                  >
                    <ng-icon
                      name="lucideClock"
                      class="text-primary-foreground text-xs"
                    />
                  </span>
                  <p class="text-sm font-medium">{{ t('queue-manager.job.Added') }}</p>
                  <p class="text-muted-foreground text-xs">
                    {{ formatDate(job()!.json.timestamp) }}
                  </p>
                </li>
                <!-- Started -->
                @if (job()!.json.processedOn) {
                  <li class="ms-6 mb-4">
                    <span
                      class="ring-background absolute -start-3 flex size-6 items-center justify-center rounded-full ring-2"
                      [class]="job()!.json.finishedOn ? statusDot['active'] : 'bg-muted'"
                    >
                      <ng-icon
                        name="lucidePlay"
                        class="text-xs text-white"
                      />
                    </span>
                    <p class="text-sm font-medium">{{ t('queue-manager.job.StartedByWorker') }}</p>
                    <p class="text-muted-foreground text-xs">
                      {{ formatDate(job()!.json.processedOn!) }}
                    </p>
                  </li>
                }
                <!-- Finished -->
                @if (job()!.json.finishedOn) {
                  <li class="ms-6">
                    <span
                      class="ring-background absolute -start-3 flex size-6 items-center justify-center rounded-full ring-2"
                      [class]="
                        job()!.state === 'failed' ? statusDot['failed'] : statusDot['completed']
                      "
                    >
                      <ng-icon
                        class="text-xs text-white"
                        [name]="job()!.state === 'failed' ? 'lucideXCircle' : 'lucideCheckCircle'"
                      />
                    </span>
                    <p class="text-sm font-medium">
                      {{
                        job()!.state === 'failed'
                          ? t('queue-manager.job.Failed')
                          : t('queue-manager.job.Completed')
                      }}
                    </p>
                    <p class="text-muted-foreground text-xs">
                      {{ formatDate(job()!.json.finishedOn!) }}
                    </p>
                  </li>
                }
              </ol>

              <!-- Attempts badge -->
              <div class="mt-3 flex items-center gap-2">
                <span class="text-muted-foreground text-xs">
                  {{ t('queue-manager.job.Attempts') }}:
                </span>
                <span
                  hlmBadge
                  variant="outline"
                >
                  {{ job()!.json.attemptsMade }}
                </span>
                <span
                  [variant]="stateVariant()"
                  hlmBadge
                >
                  {{ job()!.state }}
                </span>
              </div>
            </div>

            <hlm-separator />

            <!-- Data / Options / Logs / Error tabs -->
            <hlm-tabs
              class="flex flex-1 flex-col overflow-hidden px-6 py-4"
              tab="data"
            >
              <hlm-tabs-list>
                <button
                  hlmTabsTrigger="data"
                  value="data"
                >
                  {{ t('queue-manager.job.Data') }}
                </button>
                <button
                  hlmTabsTrigger="opts"
                  value="opts"
                >
                  {{ t('queue-manager.job.Options') }}
                </button>
                <button
                  hlmTabsTrigger="logs"
                  value="logs"
                >
                  {{ t('queue-manager.job.Logs') }}
                  @if (job()!.logs.length > 0) {
                    <span
                      class="ml-1 h-4 min-w-4 text-xs"
                      hlmBadge
                      variant="secondary"
                    >
                      {{ job()!.logs.length }}
                    </span>
                  }
                </button>
                <button
                  hlmTabsTrigger="error"
                  value="error"
                >
                  {{ t('queue-manager.job.Error') }}
                  @if (job()!.json.failedReason) {
                    <span
                      class="ml-1 h-4 min-w-4 text-xs"
                      hlmBadge
                      variant="destructive"
                    >
                      !
                    </span>
                  }
                </button>
              </hlm-tabs-list>

              <!-- Data tab -->
              <div
                class="flex-1 overflow-auto"
                [hlmTabsContent]="'data'"
              >
                <div class="relative">
                  <button
                    class="absolute top-2 right-2 h-6 w-6 p-0.5"
                    hlmBtn
                    variant="ghost"
                    title="Copy"
                    (click)="copyJson(job()!.json.data)"
                  >
                    <ng-icon name="lucideCopy" />
                  </button>
                  <pre class="bg-muted overflow-auto rounded-md p-3 text-xs">{{
                    formatJson(job()!.json.data)
                  }}</pre>
                </div>
              </div>

              <!-- Options tab -->
              <div
                class="flex-1 overflow-auto"
                [hlmTabsContent]="'opts'"
              >
                <div class="relative">
                  <button
                    class="absolute top-2 right-2 h-6 w-6 p-0.5"
                    hlmBtn
                    variant="ghost"
                    title="Copy"
                    (click)="copyJson(job()!.json.opts)"
                  >
                    <ng-icon name="lucideCopy" />
                  </button>
                  <pre class="bg-muted overflow-auto rounded-md p-3 text-xs">{{
                    formatJson(job()!.json.opts)
                  }}</pre>
                </div>
              </div>

              <!-- Logs tab -->
              <div
                class="flex-1 overflow-auto"
                [hlmTabsContent]="'logs'"
              >
                @if (job()!.logs.length === 0) {
                  <p class="text-muted-foreground py-4 text-center text-sm">
                    {{ t('queue-manager.job.NoLogs') }}
                  </p>
                } @else {
                  <ul class="space-y-1">
                    @for (log of job()!.logs; track $index) {
                      <li class="bg-muted rounded px-3 py-1 font-mono text-xs">{{ log }}</li>
                    }
                  </ul>
                }
              </div>

              <!-- Error tab -->
              <div
                class="flex-1 overflow-auto"
                [hlmTabsContent]="'error'"
              >
                @if (!job()!.json.failedReason) {
                  <p class="text-muted-foreground py-4 text-center text-sm">
                    {{ t('queue-manager.job.NoError') }}
                  </p>
                } @else {
                  <div class="space-y-3">
                    <p class="text-destructive text-sm font-medium">
                      {{ job()!.json.failedReason }}
                    </p>
                    @if (job()!.json.stacktrace.length > 0) {
                      <div class="relative">
                        <button
                          class="absolute top-2 right-2 h-6 w-6 p-0.5"
                          hlmBtn
                          variant="ghost"
                          title="Copy"
                          (click)="copyText(errorText(job()!.json))"
                        >
                          <ng-icon name="lucideCopy" />
                        </button>
                        <pre class="bg-muted overflow-auto rounded-md p-3 text-xs">{{
                          stacktraceText(job()!.json.stacktrace)
                        }}</pre>
                      </div>
                    }
                  </div>
                }
              </div>
            </hlm-tabs>
          }

          <!-- Footer actions -->
          <hlm-sheet-footer class="border-t px-6 py-4">
            <div class="flex w-full flex-wrap items-center gap-2">
              @if (canOperate() && job() && canRetry()) {
                <button
                  hlmBtn
                  variant="outline"
                  size="sm"
                  (click)="onRetry()"
                >
                  <ng-icon
                    name="lucideRefreshCw"
                    class="mr-1"
                  />
                  {{ t('queue-manager.job.Retry') }}
                </button>
              }
              @if (canOperate() && job() && canPromote()) {
                <button
                  hlmBtn
                  variant="outline"
                  size="sm"
                  (click)="onPromote()"
                >
                  <ng-icon
                    name="lucidePlay"
                    class="mr-1"
                  />
                  {{ t('queue-manager.job.Promote') }}
                </button>
              }
              @if (canAuthor() && job()) {
                <button
                  hlmBtn
                  variant="outline"
                  size="sm"
                  (click)="requestDuplicate.emit(job()!.json)"
                >
                  {{ t('queue-manager.job.Duplicate') }}
                </button>
                <button
                  hlmBtn
                  variant="outline"
                  size="sm"
                  (click)="requestEditData.emit(job()!.json)"
                >
                  {{ t('queue-manager.job.EditData') }}
                </button>
              }
              <div class="flex-1"></div>
              <button
                hlmBtn
                variant="ghost"
                size="sm"
                (click)="ctx.close()"
              >
                {{ t('Close') }}
              </button>
            </div>
          </hlm-sheet-footer>
        </ng-container>
      </hlm-sheet-content>
    </hlm-sheet>
  `,
})
export class JobDrawerComponent {
  private readonly queueService = inject(QueueService);
  private readonly transloco = inject(TranslocoService);

  protected readonly statusDot = QUEUE_STATUS_DOT;

  // inputs
  readonly open = input(false);
  readonly job = input<QueueManagerJob | null>(null);
  readonly loading = input(false);
  readonly queueName = input('');
  readonly canOperate = input(false);
  readonly canAuthor = input(false);

  // outputs
  readonly closed = output<void>();
  readonly requestDuplicate = output<QueueManagerJob['json']>();
  readonly requestEditData = output<QueueManagerJob['json']>();
  readonly refreshNeeded = output<void>();

  // derived
  protected readonly canRetry = computed(() => canRetryStatus(this.job()?.state ?? ''));
  protected readonly canPromote = computed(() => canPromoteStatus(this.job()?.state ?? ''));

  protected readonly stateVariant = computed(() => {
    const state = this.job()?.state;
    if (state === 'failed') return 'destructive' as const;
    if (state === 'completed') return 'default' as const;
    if (state === 'active') return 'default' as const;
    return 'secondary' as const;
  });

  // ─── Handlers ─────────────────────────────────────────────────────────────

  protected onClose(): void {
    this.closed.emit();
  }

  async onRetry(): Promise<void> {
    const jobId = this.job()?.json.id;
    if (!jobId) return;
    try {
      await lastValueFrom(this.queueService.retryJob(this.queueName(), jobId));
      toast.success(this.transloco.translate('queue-manager.job.RetrySuccess'));
      this.refreshNeeded.emit();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  async onPromote(): Promise<void> {
    const jobId = this.job()?.json.id;
    if (!jobId) return;
    try {
      await lastValueFrom(this.queueService.promoteJob(this.queueName(), jobId));
      toast.success(this.transloco.translate('queue-manager.job.PromoteSuccess'));
      this.refreshNeeded.emit();
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  // ─── Display helpers ───────────────────────────────────────────────────────

  protected formatJson(value: unknown): string {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }

  protected formatDate(ts: number): string {
    return new Date(ts).toLocaleString();
  }

  protected async copyJson(value: unknown): Promise<void> {
    try {
      await navigator.clipboard.writeText(JSON.stringify(value, null, 2));
      toast.success(this.transloco.translate('queue-manager.job.Copied'));
    } catch {
      // clipboard not available
    }
  }

  /** Failed reason + stacktrace as plain text, for the Error tab copy button. */
  protected errorText(json: { failedReason?: string | null; stacktrace: string[] }): string {
    const reason = json.failedReason ?? '';
    const stack = json.stacktrace.length > 0 ? `\n\n${json.stacktrace.join('\n')}` : '';
    return `${reason}${stack}`;
  }

  /** Stacktrace frames joined as one block, for the Error tab <pre>. */
  protected stacktraceText(stacktrace: string[]): string {
    return stacktrace.join('\n');
  }

  protected async copyText(value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(this.transloco.translate('queue-manager.job.Copied'));
    } catch {
      // clipboard not available
    }
  }
}
