import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCircleStop,
  lucideMoreHorizontal,
  lucidePause,
  lucidePlay,
  lucideRotateCw,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type CellContext, injectFlexRenderContext } from '@tanstack/angular-table';
import type { QueueManagerQueueSummary } from '../../queue-manager.types';

@Component({
  selector: 'au-queue-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({
      lucideMoreHorizontal,
      lucidePause,
      lucidePlay,
      lucideRotateCw,
      lucideTrash2,
      lucideCircleStop,
    }),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'queue-manager'">
      <div class="flex">
        <button
          class="h-6 w-6 p-0.5"
          [hlmDropdownMenuTrigger]="menu"
          align="start"
          hlmBtn
          variant="ghost"
        >
          <ng-icon name="lucideMoreHorizontal" />
          <span class="sr-only">{{ t('OpenMenu') }}</span>
        </button>
        <ng-template #menu>
          <hlm-dropdown-menu class="w-48">
            @if (canOperate()) {
              <button
                hlmDropdownMenuItem
                (click)="onTogglePause()"
              >
                <ng-icon
                  class="mr-2"
                  [name]="queue().isPaused ? 'lucidePlay' : 'lucidePause'"
                />
                {{
                  queue().isPaused
                    ? t('queue-manager.queue.Resume')
                    : t('queue-manager.queue.Pause')
                }}
              </button>
              <button
                hlmDropdownMenuItem
                (click)="onRetryAll()"
              >
                <ng-icon
                  name="lucideRotateCw"
                  class="mr-2"
                />
                {{ t('queue-manager.queue.RetryAll') }}
              </button>
            }
            @if (canDestroy()) {
              <hlm-dropdown-menu-separator />
              <button
                class="text-destructive"
                hlmDropdownMenuItem
                (click)="onEmpty()"
              >
                <ng-icon
                  name="lucideTrash2"
                  class="mr-2"
                />
                {{ t('queue-manager.queue.Empty') }}
              </button>
              <button
                class="text-destructive"
                [disabled]="!queue().isPaused"
                hlmDropdownMenuItem
                (click)="onObliterate()"
              >
                <ng-icon
                  name="lucideCircleStop"
                  class="mr-2"
                />
                {{ t('queue-manager.queue.Obliterate') }}
              </button>
            }
          </hlm-dropdown-menu>
        </ng-template>
      </div>
    </ng-container>
  `,
})
export class QueueListActionsCell {
  private readonly context =
    injectFlexRenderContext<CellContext<QueueManagerQueueSummary, unknown>>();

  readonly canOperate = input.required<boolean>();
  readonly canDestroy = input.required<boolean>();
  readonly onRequestTogglePause = input.required<(queue: QueueManagerQueueSummary) => void>();
  readonly onRequestRetryAll = input.required<(queue: QueueManagerQueueSummary) => void>();
  readonly onRequestEmpty = input.required<(queue: QueueManagerQueueSummary) => void>();
  readonly onRequestObliterate = input.required<(queue: QueueManagerQueueSummary) => void>();

  get queue(): () => QueueManagerQueueSummary {
    return () => this.context.row.original;
  }

  onTogglePause() {
    this.onRequestTogglePause()(this.context.row.original);
  }

  onRetryAll() {
    this.onRequestRetryAll()(this.context.row.original);
  }

  onEmpty() {
    this.onRequestEmpty()(this.context.row.original);
  }

  onObliterate() {
    this.onRequestObliterate()(this.context.row.original);
  }
}
