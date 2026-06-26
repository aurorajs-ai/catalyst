import { DestroyRef, inject, signal, type Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import type { QueueManagerQueueSummary, QueueManagerRedisStats } from '../../queue-manager.types';
import { QueueService } from './queue.service';

export const POLLING_INTERVAL_MS = 3_000;

export interface QueuePollingState {
  queues: Signal<QueueManagerQueueSummary[]>;
  redisStats: Signal<QueueManagerRedisStats | null>;
  loading: Signal<boolean>;
  /** True when the last fetch errored AND there is no previously-loaded data to show. */
  error: Signal<boolean>;
  refresh: () => void;
}

/**
 * Composable that polls getQueues + getRedisStats every POLLING_INTERVAL_MS.
 * Polling pauses automatically when the browser tab is hidden (document.hidden).
 *
 * Uses a visibility-change listener to trigger an immediate re-fetch when the
 * tab becomes visible again. The interval tick skips the fetch while hidden.
 *
 * Must be called inside an Angular injection context (component constructor).
 */
export function useQueuePolling(): QueuePollingState {
  const service = inject(QueueService);
  const destroyRef = inject(DestroyRef);

  const queues = signal<QueueManagerQueueSummary[]>([]);
  const redisStats = signal<QueueManagerRedisStats | null>(null);
  const loading = signal(false);
  const error = signal(false);

  function doFetch(): void {
    loading.set(true);
    service.getQueues().subscribe({
      next: (data) => {
        queues.set(data);
        error.set(false);
        loading.set(false);
      },
      error: () => {
        // Only surface the error state when there is no existing data to display.
        if (queues().length === 0) error.set(true);
        loading.set(false);
      },
    });
    service.getRedisStats().subscribe({
      next: (data) => {
        redisStats.set(data);
        // Queues fetch handles the error signal; a successful stats fetch clears it.
        error.set(false);
      },
      error: () => {
        if (redisStats() === null) error.set(true);
      },
    });
  }

  // Re-fetch immediately when the tab regains visibility
  const onVisibility = () => {
    if (!document.hidden) doFetch();
  };
  document.addEventListener('visibilitychange', onVisibility);
  destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', onVisibility));

  // Tick every POLLING_INTERVAL_MS; skip while hidden
  interval(POLLING_INTERVAL_MS)
    .pipe(takeUntilDestroyed(destroyRef))
    .subscribe(() => {
      if (!document.hidden) doFetch();
    });

  // Initial load
  doFetch();

  return { queues, redisStats, loading, error, refresh: doFetch };
}
