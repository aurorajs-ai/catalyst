import { inject, OnDestroy, Service, signal } from '@angular/core';
import { TokenStore } from '@aurora';
import type { ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { environment } from '@src/src/environments/environment';
import { io, type Socket } from 'socket.io-client';

const GATEWAY_NAMESPACE = '/production-dashboard';

/**
 * Derives the WebSocket base URL for the `production-dashboard` gateway from
 * the REST API base URL: strips a trailing `/api` segment (if present) and
 * appends the gateway namespace. socket.io-client resolves `http(s)://` to
 * `ws(s)://` automatically.
 */
export function productionDashboardSocketUrl(restApiUrl: string): string {
  return restApiUrl.replace(/\/api$/, '') + GATEWAY_NAMESPACE;
}

/**
 * Client for the `production-dashboard` WebSocket gateway (see the
 * `production-planning-realtime-dashboard` capability spec). Connects with
 * infinite reconnection (a planning-floor tablet may lose wifi for minutes),
 * authenticates via JWT in the handshake (`auth.token`), and exposes the
 * operator's positions as a signal fed by `positions:initial` (snapshot on
 * connect) and `positions:refresh` (live push on `production-order-position`
 * domain events, server-side).
 */
@Service()
export class ProductionDashboardSocketService implements OnDestroy {
  private readonly tokenStore = inject(TokenStore);

  /** Full array of positions — replaced wholesale on every `initial`/`refresh` event. */
  readonly positions = signal<ProductionPlanningProductionOrderPosition[]>([]);
  readonly connected = signal(false);

  private socket: Socket | null = null;

  connect(): void {
    if (this.socket?.connected) return;

    this.socket = io(productionDashboardSocketUrl(environment.api.rest), {
      auth: { token: this.tokenStore.accessToken() },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket.on('connect', () => this.connected.set(true));
    this.socket.on('disconnect', () => this.connected.set(false));

    this.socket.on(
      'positions:initial',
      (positions: ProductionPlanningProductionOrderPosition[]) => {
        this.positions.set(positions);
      },
    );

    this.socket.on(
      'positions:refresh',
      (positions: ProductionPlanningProductionOrderPosition[]) => {
        this.positions.set(positions);
      },
    );

    this.socket.on('connect_error', (error: Error) => {
      // eslint-disable-next-line no-console
      console.error('[ProductionDashboardSocket] Connection error:', error.message);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected.set(false);
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
