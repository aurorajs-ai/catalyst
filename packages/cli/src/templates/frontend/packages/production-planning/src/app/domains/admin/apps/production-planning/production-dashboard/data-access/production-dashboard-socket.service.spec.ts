import { TestBed } from '@angular/core/testing';
import { SessionRecoveryCoordinatorService, TokenStore } from '@aurora';
import type { ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import { io } from 'socket.io-client';
import { vi } from 'vitest';

import {
  ProductionDashboardSocketService,
  productionDashboardSocketUrl,
} from './production-dashboard-socket.service';

vi.mock('socket.io-client', () => ({ io: vi.fn() }));

describe('productionDashboardSocketUrl', () => {
  it('should strip the /api suffix and append the gateway namespace', () => {
    expect(productionDashboardSocketUrl('http://localhost:8080/api')).toBe(
      'http://localhost:8080/production-dashboard',
    );
  });

  it('should work with a production https URL', () => {
    expect(productionDashboardSocketUrl('https://api.example.com/api')).toBe(
      'https://api.example.com/production-dashboard',
    );
  });

  it('should not strip "/api" if it is not a trailing path segment', () => {
    // "/apiary" must not be mistaken for "/api" — only a trailing /api is stripped.
    expect(productionDashboardSocketUrl('https://example.com/apiary')).toBe(
      'https://example.com/apiary/production-dashboard',
    );
  });

  it('should handle a base URL without an /api suffix', () => {
    expect(productionDashboardSocketUrl('http://localhost:8080')).toBe(
      'http://localhost:8080/production-dashboard',
    );
  });
});

describe('ProductionDashboardSocketService', () => {
  let service: ProductionDashboardSocketService;
  let handlers: Record<string, (...args: unknown[]) => void>;
  let fakeSocket: {
    connected: boolean;
    on: ReturnType<typeof vi.fn>;
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  };
  let token: string;
  let generation: number;
  let recoverForOperation: ReturnType<typeof vi.fn>;

  const positionsBatch = (ids: string[]) =>
    ids.map((id) => ({ id })) as unknown as ProductionPlanningProductionOrderPosition[];

  /** Simulates socket.io-client invoking the registered `auth` callback for the current
   * connection attempt (design D7: evaluated on every engine `open`, real or reconnection).
   * Reads the MOST RECENT `io()` call — `io` is a module-level mock shared across every test in
   * this file, so its `mock.calls` accumulate across tests. */
  const simulateAuthAttempt = () => {
    const calls = vi.mocked(io).mock.calls;
    const options = calls[calls.length - 1][1] as {
      auth: (cb: (data: object) => void) => void;
    };
    options.auth(vi.fn());
  };

  beforeEach(() => {
    handlers = {};
    token = 'test-token';
    generation = 0;
    recoverForOperation = vi.fn();
    fakeSocket = {
      connected: false,
      on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
        handlers[event] = cb;
      }),
      connect: vi.fn(),
      disconnect: vi.fn(),
    };
    vi.mocked(io).mockReturnValue(fakeSocket as never);

    TestBed.configureTestingModule({
      providers: [
        ProductionDashboardSocketService,
        {
          provide: TokenStore,
          useValue: { accessToken: () => token, identityGeneration: () => generation },
        },
        { provide: SessionRecoveryCoordinatorService, useValue: { recoverForOperation } },
      ],
    });

    service = TestBed.inject(ProductionDashboardSocketService);
  });

  it('sets the positions signal to the snapshot array on positions:initial', () => {
    service.connect();
    const initial = positionsBatch(['pos-1', 'pos-2']);

    handlers['positions:initial'](initial);

    expect(service.positions()).toEqual(initial);
  });

  it('replaces the positions signal wholesale with the pushed array on positions:refresh', () => {
    service.connect();
    handlers['positions:initial'](positionsBatch(['pos-1', 'pos-2']));

    const refreshed = positionsBatch(['pos-3']);
    handlers['positions:refresh'](refreshed);

    // Contract: the server pushes the FULL live-positions ARRAY on refresh. The signal must
    // hold exactly that array — filterable/iterable downstream (`.filter()`, `@for`). A `{}`
    // payload regression on the server side would surface here as a non-array signal value.
    expect(service.positions()).toEqual(refreshed);
    expect(Array.isArray(service.positions())).toBe(true);
  });

  it('tracks the connection state via connect/disconnect socket events', () => {
    service.connect();

    handlers['connect']();
    expect(service.connected()).toBe(true);

    handlers['disconnect']();
    expect(service.connected()).toBe(false);
  });

  it('clears the positions signal on disconnect() so the next operator never sees stale batch ids', () => {
    service.connect();
    handlers['positions:initial'](positionsBatch(['pos-1', 'pos-2']));
    expect(service.positions()).not.toEqual([]);

    service.disconnect();

    expect(service.positions()).toEqual([]);
  });

  it('reads the current token from TokenStore on every invocation of the auth callback', () => {
    service.connect();

    const calls = vi.mocked(io).mock.calls;
    const options = calls[calls.length - 1][1] as { auth?: unknown };
    expect(typeof options.auth).toBe('function');
    const authCallback = options.auth as (cb: (data: object) => void) => void;

    const firstAck = vi.fn();
    authCallback(firstAck);
    expect(firstAck).toHaveBeenCalledWith({ token: 'test-token' });

    token = 'refreshed-token';
    const secondAck = vi.fn();
    authCallback(secondAck);
    expect(secondAck).toHaveBeenCalledWith({ token: 'refreshed-token' });
  });

  describe('recovery after an unauthorized connect_error', () => {
    it('asks the recovery coordinator once, stamped with the generation of the rejected attempt', () => {
      generation = 7;
      recoverForOperation.mockReturnValue(of('retry' as const));
      service.connect();
      simulateAuthAttempt();
      // A later identity change must not leak into the stamp of the rejected attempt.
      generation = 8;

      handlers['connect_error'](new Error('unauthorized'));

      expect(recoverForOperation).toHaveBeenCalledTimes(1);
      expect(recoverForOperation).toHaveBeenCalledWith(7);
    });

    it('reconnects with the refreshed token on a retry outcome', () => {
      recoverForOperation.mockReturnValue(of('retry' as const));
      service.connect();
      simulateAuthAttempt();

      handlers['connect_error'](new Error('unauthorized'));

      expect(fakeSocket.connect).toHaveBeenCalledTimes(1);
      expect(fakeSocket.disconnect).not.toHaveBeenCalled();
    });

    it('stops and disconnects on a terminate outcome, without reconnecting', () => {
      recoverForOperation.mockReturnValue(of('terminate' as const));
      service.connect();
      simulateAuthAttempt();

      handlers['connect_error'](new Error('unauthorized'));

      expect(fakeSocket.disconnect).toHaveBeenCalledTimes(1);
      expect(fakeSocket.connect).not.toHaveBeenCalled();
    });

    it('stops without a second recovery call when the retried attempt is rejected again', () => {
      recoverForOperation.mockReturnValue(of('retry' as const));
      service.connect();
      simulateAuthAttempt();

      handlers['connect_error'](new Error('unauthorized'));
      expect(recoverForOperation).toHaveBeenCalledTimes(1);

      handlers['connect_error'](new Error('unauthorized'));

      // Loop guard (D7): the server rejected a token the coordinator just produced, so asking
      // again cannot help — this test would fail if the guard were removed (a broken loop calls
      // recoverForOperation a second time here).
      expect(recoverForOperation).toHaveBeenCalledTimes(1);
      expect(fakeSocket.disconnect).toHaveBeenCalledTimes(1);
    });

    it('resets the retry guard on a successful connect', () => {
      recoverForOperation.mockReturnValue(of('retry' as const));
      service.connect();
      simulateAuthAttempt();

      handlers['connect_error'](new Error('unauthorized'));
      handlers['connect']();
      handlers['connect_error'](new Error('unauthorized'));

      expect(recoverForOperation).toHaveBeenCalledTimes(2);
    });

    it('does not ask the recovery coordinator for a non-unauthorized rejection', () => {
      service.connect();
      simulateAuthAttempt();

      handlers['connect_error'](new Error('xhr poll error'));

      expect(recoverForOperation).not.toHaveBeenCalled();
      expect(fakeSocket.disconnect).not.toHaveBeenCalled();
      expect(fakeSocket.connect).not.toHaveBeenCalled();
    });
  });
});
