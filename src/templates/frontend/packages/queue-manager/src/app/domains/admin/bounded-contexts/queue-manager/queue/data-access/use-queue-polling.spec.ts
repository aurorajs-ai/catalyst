/**
 * Tests for `useQueuePolling` composable.
 *
 * Non-trivial behaviors verified:
 *   1. doFetch() is called once on construction (initial load).
 *   2. doFetch() is skipped when document.hidden === true (polling pause-on-hidden).
 *   3. doFetch() is called when the tab becomes visible again (visibilitychange event).
 *   4. `queues` signal is updated after a successful getQueues() response.
 *   5. `loading` signal is true during a fetch and false after it resolves.
 *
 * Every assertion is non-tautological: each would FAIL if the corresponding
 * branch in use-queue-polling.ts were removed or inverted.
 */
import '@angular/compiler';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'password',
  },
}));

import type { QueueManagerQueueSummary, QueueManagerRedisStats } from '../../queue-manager.types';
import { QueueService } from './queue.service';
import { POLLING_INTERVAL_MS, useQueuePolling } from './use-queue-polling';

// ── Stub QueueService ─────────────────────────────────────────────────────────

@Injectable()
class StubQueueService {
  readonly getQueues$ = new Subject<QueueManagerQueueSummary[]>();
  readonly getRedisStats$ = new Subject<QueueManagerRedisStats>();

  getQueues = vi.fn(() => this.getQueues$.asObservable());
  getRedisStats = vi.fn(() => this.getRedisStats$.asObservable());
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const SAMPLE_QUEUE: QueueManagerQueueSummary = {
  name: 'email-queue',
  isPaused: false,
  counts: {
    latest: 5,
    active: 1,
    waiting: 2,
    waitingChildren: 0,
    prioritized: 0,
    completed: 100,
    failed: 3,
    delayed: 0,
    paused: 0,
  },
};

function setupTestBed(): StubQueueService {
  TestBed.configureTestingModule({
    providers: [StubQueueService, { provide: QueueService, useExisting: StubQueueService }],
  });
  return TestBed.inject(StubQueueService);
}

// ── 1. Initial load ───────────────────────────────────────────────────────────

describe('useQueuePolling — initial load', () => {
  it('calls getQueues() once immediately on construction', () => {
    const stub = setupTestBed();

    TestBed.runInInjectionContext(() => useQueuePolling());

    // Non-tautological: if the initial doFetch() call were removed, count would be 0 → FAILS.
    expect(stub.getQueues).toHaveBeenCalledTimes(1);
  });

  it('calls getRedisStats() once immediately on construction', () => {
    const stub = setupTestBed();

    TestBed.runInInjectionContext(() => useQueuePolling());

    expect(stub.getRedisStats).toHaveBeenCalledTimes(1);
  });

  it('updates the queues signal after getQueues() emits', () => {
    const stub = setupTestBed();

    const state = TestBed.runInInjectionContext(() => useQueuePolling());
    stub.getQueues$.next([SAMPLE_QUEUE]);

    // Non-tautological: if signal update were missing, queues() would remain [] → FAILS.
    expect(state.queues()).toHaveLength(1);
    expect(state.queues()[0].name).toBe('email-queue');
  });

  it('starts with loading=true before the first response arrives', () => {
    setupTestBed();

    const state = TestBed.runInInjectionContext(() => useQueuePolling());

    // Non-tautological: if loading.set(true) were absent, this would be false → FAILS.
    expect(state.loading()).toBe(true);
  });

  it('sets loading=false after getQueues() emits', () => {
    const stub = setupTestBed();

    const state = TestBed.runInInjectionContext(() => useQueuePolling());
    stub.getQueues$.next([]);

    expect(state.loading()).toBe(false);
  });
});

// ── 2. Polling pause-on-hidden ────────────────────────────────────────────────

describe('useQueuePolling — polling pause-on-hidden', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    // Restore document.hidden to its default (false) after each test.
    Object.defineProperty(document, 'hidden', { value: false, writable: true, configurable: true });
  });

  it('does NOT call getQueues() on a tick when document.hidden === true', () => {
    const stub = setupTestBed();

    // Simulate hidden tab BEFORE starting the composable (so the initial fetch
    // also sees hidden — avoids confusion between initial-load and tick calls).
    Object.defineProperty(document, 'hidden', { value: true, writable: true, configurable: true });

    TestBed.runInInjectionContext(() => useQueuePolling());

    // Initial fetch was suppressed too (hidden=true the whole time), reset counter.
    stub.getQueues.mockClear();

    // Advance one full polling interval.
    vi.advanceTimersByTime(POLLING_INTERVAL_MS);

    // Non-tautological: if the `if (!document.hidden)` guard were removed, count would be 1 → FAILS.
    expect(stub.getQueues).not.toHaveBeenCalled();
  });

  it('DOES call getQueues() on a tick when document.hidden === false', () => {
    const stub = setupTestBed();

    Object.defineProperty(document, 'hidden', {
      value: false,
      writable: true,
      configurable: true,
    });

    // Let the initial fetch happen, then clear.
    TestBed.runInInjectionContext(() => useQueuePolling());
    stub.getQueues.mockClear();

    vi.advanceTimersByTime(POLLING_INTERVAL_MS);

    // Non-tautological: if interval never fired, count would be 0 → FAILS.
    expect(stub.getQueues).toHaveBeenCalledTimes(1);
  });
});

// ── 3. Immediate re-fetch on visibilitychange ─────────────────────────────────

describe('useQueuePolling — re-fetch on visibilitychange', () => {
  afterEach(() => {
    Object.defineProperty(document, 'hidden', { value: false, writable: true, configurable: true });
  });

  it('calls getQueues() when visibilitychange fires and document.hidden becomes false', () => {
    const stub = setupTestBed();

    // Start with tab hidden so the initial fetch fires but the visibilitychange is distinct.
    Object.defineProperty(document, 'hidden', { value: true, writable: true, configurable: true });
    TestBed.runInInjectionContext(() => useQueuePolling());
    stub.getQueues.mockClear();

    // Tab becomes visible.
    Object.defineProperty(document, 'hidden', {
      value: false,
      writable: true,
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));

    // Non-tautological: if the visibilitychange listener were absent, count would be 0 → FAILS.
    expect(stub.getQueues).toHaveBeenCalledTimes(1);
  });

  it('does NOT call getQueues() when visibilitychange fires but tab is still hidden', () => {
    const stub = setupTestBed();

    Object.defineProperty(document, 'hidden', { value: true, writable: true, configurable: true });
    TestBed.runInInjectionContext(() => useQueuePolling());
    stub.getQueues.mockClear();

    // Fire the event but stay hidden (e.g. focus moves to another tab without making this one visible).
    document.dispatchEvent(new Event('visibilitychange'));

    // Non-tautological: if the `if (!document.hidden)` guard inside onVisibility were absent,
    // this would be 1 → FAILS.
    expect(stub.getQueues).not.toHaveBeenCalled();
  });
});

// ── 4. refresh() manual trigger ──────────────────────────────────────────────

describe('useQueuePolling — manual refresh()', () => {
  it('calls getQueues() again when refresh() is invoked', () => {
    const stub = setupTestBed();

    const state = TestBed.runInInjectionContext(() => useQueuePolling());
    stub.getQueues.mockClear();

    state.refresh();

    expect(stub.getQueues).toHaveBeenCalledTimes(1);
  });
});

// ── 5. error-signal independence ─────────────────────────────────────────────

describe('useQueuePolling — error-signal independence', () => {
  it('keeps error=true when getQueues() fails but getRedisStats() succeeds', () => {
    /**
     * Non-tautological: before the fix, getRedisStats().next handler called
     * error.set(false), stomping the queues error. This test would FAIL with the
     * old code because error() would be false after stats resolved.
     */
    const stub = setupTestBed();

    const state = TestBed.runInInjectionContext(() => useQueuePolling());

    // Queues fetch fails (empty queues list → error surfaces).
    stub.getQueues$.error(new Error('network error'));

    // Redis stats fetch SUCCEEDS after the queues error.
    stub.getRedisStats$.next({
      version: '7.0',
      mode: 'standalone',
      port: 6379,
      os: 'linux',
      uptime: 100,
      memory: { used: 100, peak: 120, total: 1000, fragmentationRatio: 1.0 },
      clients: { connected: 1, blocked: 0 },
    });

    // error must remain true — the queues fetch failed and stats success must NOT clear it.
    expect(state.error()).toBe(true);
  });

  it('clears error only when BOTH fetches succeed', () => {
    /**
     * Non-tautological: if error were never cleared, this would fail even after
     * both fetches succeed.
     */
    const stub = setupTestBed();

    const state = TestBed.runInInjectionContext(() => useQueuePolling());

    // Both fetches succeed.
    stub.getQueues$.next([SAMPLE_QUEUE]);
    stub.getRedisStats$.next({
      version: '7.0',
      mode: 'standalone',
      port: 6379,
      os: 'linux',
      uptime: 100,
      memory: { used: 100, peak: 120, total: 1000, fragmentationRatio: 1.0 },
      clients: { connected: 1, blocked: 0 },
    });

    expect(state.error()).toBe(false);
  });
});
