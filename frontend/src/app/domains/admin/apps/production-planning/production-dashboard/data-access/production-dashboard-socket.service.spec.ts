import { TestBed } from '@angular/core/testing';
import { TokenStore } from '@aurora';
import type { ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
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
    disconnect: ReturnType<typeof vi.fn>;
  };

  const positionsBatch = (ids: string[]) =>
    ids.map((id) => ({ id })) as unknown as ProductionPlanningProductionOrderPosition[];

  beforeEach(() => {
    handlers = {};
    fakeSocket = {
      connected: false,
      on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
        handlers[event] = cb;
      }),
      disconnect: vi.fn(),
    };
    vi.mocked(io).mockReturnValue(fakeSocket as never);

    TestBed.configureTestingModule({
      providers: [
        ProductionDashboardSocketService,
        { provide: TokenStore, useValue: { accessToken: () => 'test-token' } },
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
});
